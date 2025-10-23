# ------------------------------------------------------------------------------
#                                     IMPORTS
# ------------------------------------------------------------------------------

# System
import json
from typing import Optional

# Convert PDF to Image
from pdf2image import convert_from_bytes
import io
from PIL import Image

# Environment Setup
from dotenv import load_dotenv
load_dotenv()

# FastAPI
from fastapi import APIRouter, UploadFile, HTTPException, File, Form, Depends
from fastapi.responses import JSONResponse


# Models
from models.schemas import EntityList, EntityExtractionRequest

# Services
from services.multimodal_llm_service import extract_entities_with_multimodal_llm
from services.document_classifier_service import classify_document_type


# FastAPI Router
router = APIRouter(
    prefix="/api/entities",
    tags=["Entity Extraction"],
    responses={404: {"description": "Not found"}},
)

# --- Presets definidos localmente ---
INE_PRESETS = [
    {"name": "CURP", "description": "Devuelve el código perteneciente al campo CURP. Ej.: 'SACA650818HMCLNN09'."},
    {"name": "RFC", "description": "Primeros 10 caracteres del CURP..."},
    {"name": "Nombres", "description": "Devuelve solamente el/los nombres de pila de la persona."},
    {"name": "Apellido Paterno", "description": "Devuelve el primer apellido de la persona."},
    {"name": "Apellido Materno", "description": "Devuelve el segundo apellido de la persona (si existe en la credencial)."},
    {"name": "Clave de Elector", "description": "Devuelve el valor exacto de 'CLAVE DE ELECTOR'."}
]

COMPROBANTEDOMICILIO_PRESETS = [
    {"name": "Calle", "description": "Nombre de la calle del domicilio."},
    {"name": "Número Exterior", "description": "Número exterior del domicilio."},
    {"name": "Colonia", "description": "Colonia o barrio."},
    {"name": "Código Postal", "description": "CP de 5 dígitos si se logra detectar."}
]

# ------------------------------------------------------------------------------
#                               CONTROLLERS DEFINITIONS
# ------------------------------------------------------------------------------

@router.post("/extract", response_description="Extract entities from document")
async def extract_entities_with_llm(
    file: UploadFile = File(...),
    entities_json: str = Form(...),
    params: EntityExtractionRequest = Depends()
):

    return JSONResponse(
        status_code=200,
        content={"message": "Entity extraction with OCR feature is disabled in this API. Plase use the multimodal endpoint."}
    )

@router.post("/extract-multimodal", response_description="Extract entities from document using multimodal LLM")
async def extract_entities_multimodal(
    file: UploadFile = File(...),
    entities_json: str = Form(...),
    model_id: Optional[str] = Form(None)
):
    """
    Extract specified entities from an uploaded document using a multimodal LLM.
    """
    try:
        # Read the file content
        file_content = await file.read()

        # Convert PDF to Image
        if (file.content_type == "application/pdf"):
            try:
                images = convert_from_bytes(file_content)
                
                # Get image dimensions
                widths, heigths = zip(*(i.size for i in images))

                # Get combined images dimensions
                total_width = max(widths)
                total_heigth = sum(heigths)

                # Create a new image with all pages
                combined_image = Image.new("RGB",(total_width,total_heigth))

                y_offset = 0
                for image in images:
                    combined_image.paste(image, (0, y_offset))
                    y_offset += image.height
                
                # Save combined image in memory
                img_byte_arr = io.BytesIO()
                combined_image.save(img_byte_arr, format='PNG')
                img_byte_arr.seek(0)
                file_content = img_byte_arr.getvalue()

            except Exception as e:
                    raise HTTPException(status_code=400, detail=e)
        
        # Parse entities JSON
        try:
            entities_dict = json.loads(entities_json)
            entity_list = EntityList(**entities_dict)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid entities JSON format")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid entity list: {str(e)}")
        
        # Call the multimodal extraction service
        result = extract_entities_with_multimodal_llm(
            file_bytes=file_content,
            entityList=entity_list,
            model_id=model_id
        )
        
        return JSONResponse(content=result)
        
    except Exception as e:
        print(f"Error during multimodal entity extraction: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error during multimodal entity extraction: {str(e)}")


@router.post("/extract-auto", response_description="Clasifica y extrae entidades automáticamente")
async def extract_auto(
    file: UploadFile = File(...),
    model_id: Optional[str] = Form(None)
):
    try:
        # Leer contenido del archivo
        file_content = await file.read()

        # Si es PDF, convertir a imagen (misma lógica que ya tenés)
        if file.content_type == "application/pdf":
            images = convert_from_bytes(file_content)
            total_width, total_height = max(i.width for i in images), sum(i.height for i in images)
            combined_image = Image.new("RGB", (total_width, total_height))
            y_offset = 0
            for i in images:
                combined_image.paste(i, (0, y_offset))
                y_offset += i.height
            img_byte_arr = io.BytesIO()
            combined_image.save(img_byte_arr, format="PNG")
            img_byte_arr.seek(0)
            file_content = img_byte_arr.getvalue()

        # Paso 1: Clasificar documento
        doc_type = classify_document_type(file_content)
        print("Documento clasificado como:", doc_type)

        if doc_type == "INE":
            selected_presets = INE_PRESETS
        elif doc_type == "COMPROBANTE_DOMICILIO":
            selected_presets = COMPROBANTEDOMICILIO_PRESETS
        else:
            raise HTTPException(status_code=400, detail="No se pudo clasificar el documento")

        # Paso 2: Convertir presets en EntityList
        entities_dict = {"entities": selected_presets}
        entity_list = EntityList(**entities_dict)

        # Paso 3: Extraer entidades
        result = extract_entities_with_multimodal_llm(
            file_bytes=file_content,
            entityList=entity_list,
            model_id=model_id
        )

        return JSONResponse(content={
            "document_type": doc_type,
            "entities": result
        })

    except Exception as e:
        print("Error en extract-auto:", e)
        raise HTTPException(status_code=500, detail=str(e))