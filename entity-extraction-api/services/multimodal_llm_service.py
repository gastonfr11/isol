# ------------------------------------------------------------------------------
#                                     IMPORTS
# ------------------------------------------------------------------------------

# System Imports
import os
import base64
from typing import Dict
from models.schemas import EntityList

# Watsonx.ai
from ibm_watsonx_ai import Credentials
from ibm_watsonx_ai.foundation_models import ModelInference
from ibm_watsonx_ai.foundation_models.schema import TextChatParameters

# Environment Setup
from dotenv import load_dotenv

load_dotenv()

# ------------------------------------------------------------------------------
#                               FUNCTIONS DEFINITIONS
# ------------------------------------------------------------------------------

def extract_entities_with_multimodal_llm(file_bytes, entityList: EntityList, model_id: str = None) -> Dict:
    """
    Extracts entities from a given file using a multimodal LLM.

    Args:
        file_bytes (bytes): The bytes of the file to analyze.
        entityList (EntityList): The list of entities to extract.
        model_id (str, optional): The ID of the model to use. Defaults to None.

    Returns:
        Dict: A dictionary containing the extracted entities and their values.
    """
    # Convert image to base64
    image_base64 = base64.b64encode(file_bytes).decode("utf-8")

    # Create the list of entities to extract
    entities_to_extract = ", ".join(
        [f"{entity.name} ({entity.description})" for entity in entityList.entities]
    )

    # Define chat parameters
    params = TextChatParameters(
        temperature=0.0,
        max_tokens=2000,
        presence_penalty=0,
        response_format={
            "type": "json_object"
        }
    )
    
    # Initialize the model
    model = ModelInference(
        model_id=model_id or os.getenv('WATSONX_MODEL_ID'),
        credentials=Credentials(
        url="https://us-south.ml.cloud.ibm.com",
        api_key=os.getenv("WATSONX_API_KEY")
        ),
        project_id=os.getenv('WATSONX_PROJECT_ID'),
        params=params
    )
    
    # Create the messages for the chat
    messages = [
        {
            "role": "system",
            "content": [
                {
                    "type": "text",
                    "text": "Tu trabajo es extraer entidades de imágenes. En caso de no lograr encontrar la entidad a extraer, debes retornar \"No detectada.\". El output debe ser un JSON estructurado con el nombre de la entidad y su valor correspondiente."
                }
            ]
        },
        {
            "role": "user",
            "content": [
                {
                    "type": "text",
                    "text": f"Extrae las siguientes entidades de la imagen: {entities_to_extract}."
                },
                {
                    "type": "image_url",
                    "image_url": {
                        "url": f"data:image/jpeg;base64,{image_base64}",
                    }
                }
            ]
        }
    ]
    
    # Generate response using the chat method
    response = model.chat(messages=messages)
    print(response)

    return response
