from django.db import models
import json
from bson import ObjectId

class ObjectIdEncoder(json.JSONEncoder):
    """Custom JSON encoder that handles ObjectId serialization"""
    def default(self, obj):
        if isinstance(obj, ObjectId):
            return str(obj)
        return super().default(obj)

class MongoJSONField(models.TextField):
    """
    Custom JSONField for MongoDB that properly handles ObjectId serialization.
    Stores data as JSON string in a TextField.
    """
    
    def get_prep_value(self, value):
        """Convert Python objects to database format."""
        if value is None:
            return None
        
        # If it's already a string, check if it's valid JSON
        if isinstance(value, str):
            try:
                # Test if it's valid JSON by parsing it
                json.loads(value)
                return value  # Return the string as is if it's valid JSON
            except (json.JSONDecodeError, TypeError):
                # If not valid JSON, convert to JSON string
                return json.dumps(value, cls=ObjectIdEncoder)
        
        # For other types (lists, dicts), convert to JSON string
        return json.dumps(value, cls=ObjectIdEncoder)
    
    def from_db_value(self, value, expression, connection):
        """Convert from database format to Python objects."""
        if value is None:
            return None
        try:
            return json.loads(value)
        except (TypeError, json.JSONDecodeError):
            return value
    
    def to_python(self, value):
        """Convert the value to correct Python object."""
        if value is None:
            return None
        
        # If it's already a list or dict, just return it
        if isinstance(value, (list, dict)):
            return value
        
        # If it's a string, try to parse as JSON
        if isinstance(value, str):
            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value
        
        return value
    
    def value_to_string(self, obj):
        """Serialize the field's value."""
        value = self.value_from_object(obj)
        return self.get_prep_value(value)