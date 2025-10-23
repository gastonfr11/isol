# ------------------------------------------------------------------------------
# DOCUMENT CLASSIFICATION SERVICE
# ------------------------------------------------------------------------------

import os, base64
from ibm_watsonx_ai import Credentials
from ibm_watsonx_ai.foundation_models import ModelInference
from ibm_watsonx_ai.foundation_models.schema import TextChatParameters
from dotenv import load_dotenv

load_dotenv()

def classify_document_type(file_bytes):
    """
    Clasifica un documento en base a su imagen usando Watsonx.ai
    Retorna una string: 'INE' o 'COMPROBANTE_DOMICILIO'
    """
    image_base64 = base64.b64encode(file_bytes).decode("utf-8")

    params = TextChatParameters(
        temperature=0.0,
        max_tokens=100,
        response_format={"type": "json_object"}
    )

    model = ModelInference(
        model_id=os.getenv("WATSONX_MODEL_ID"),
        credentials=Credentials(
            url="https://us-south.ml.cloud.ibm.com",
            api_key=os.getenv("WATSONX_API_KEY")
        ),
        project_id=os.getenv("WATSONX_PROJECT_ID"),
        params=params
    )

    messages = [
        {
            "role": "system",
            "content": [
                {"type": "text", "text": "Tu trabajo es identificar el tipo de documento en una imagen. Solo devuelve 'INE' o 'COMPROBANTE_DOMICILIO'."}
            ]
        },
        {
            "role": "user",
            "content": [
                {"type": "text", "text": "¿Qué tipo de documento es esta imagen? Devuelve el tipo exacto ('INE' o 'COMPROBANTE_DOMICILIO')."},
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}}
            ]
        }
    ]

    response = model.chat(messages=messages)
    try:
        content = response["choices"][0]["message"]["content"]
        if "INE" in content.upper():
            return "INE"
        elif "DOMICILIO" in content.upper():
            return "COMPROBANTE_DOMICILIO"
        else:
            return "DESCONOCIDO"
    except Exception as e:
        print("Error clasificando documento:", e)
        return "DESCONOCIDO"
