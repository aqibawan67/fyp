from bson import ObjectId
import json

class ObjectIdJSONEncoder(json.JSONEncoder):
    """JSON encoder that converts ObjectId to string"""
    def default(self, obj):
        if isinstance(obj, ObjectId):
            return str(obj)
        return super().default(obj)

def serialize_with_objectid(data):
    """Helper function to serialize data that may contain ObjectIds"""
    return json.loads(json.dumps(data, cls=ObjectIdJSONEncoder))