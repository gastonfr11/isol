# ------------------------------------------------------------------------------
#                                     IMPORTS
# ------------------------------------------------------------------------------

from typing import List, Optional
from pydantic import BaseModel

# ------------------------------------------------------------------------------
#                                     SCHEMAS
# ------------------------------------------------------------------------------

class Entity(BaseModel):
    name: str
    description: str

class EntityList(BaseModel):
    entities: list[Entity]
    
class EntityExtractionRequest(BaseModel):
    languages_list: List[str] = ["es"]
    table_processing: bool = True
    keep_cos: bool = False
    model_id: Optional[str] = None