from functools import wraps
from rest_framework.response import Response
from rest_framework import status
import jwt
from django.conf import settings

def role_required(allowed_roles):
    """
    Decorator to restrict access to views based on user roles.
    """
    def decorator(view_func):
        @wraps(view_func)
        def wrapped_view(self, request, *args, **kwargs):
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response({"detail": "Unauthorized"}, status=status.HTTP_401_UNAUTHORIZED)
            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, settings.JWT_SECRET, algorithms=['HS256'])
                if payload.get('role') not in allowed_roles:
                    return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
                request.user_id = payload.get('user_id')  # Attach user_id to the request
            except jwt.ExpiredSignatureError:
                return Response({"detail": "Token has expired"}, status=status.HTTP_401_UNAUTHORIZED)
            except jwt.InvalidTokenError:
                return Response({"detail": "Invalid token"}, status=status.HTTP_401_UNAUTHORIZED)
            return view_func(self, request, *args, **kwargs)
        return wrapped_view
    return decorator