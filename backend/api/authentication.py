import os
from dataclasses import dataclass

import jwt
from rest_framework import authentication, exceptions

from .models import Profile


@dataclass
class SupabaseUser:
    supabase_user_id: str
    profile: Profile

    @property
    def is_authenticated(self):
        return True

    @property
    def role(self):
        return self.profile.role


class SupabaseAuthentication(authentication.BaseAuthentication):
    www_authenticate_realm = "api"

    def authenticate(self, request):
        header = authentication.get_authorization_header(request).split()
        if not header or header[0].lower() != b"bearer":
            return None
        if len(header) != 2:
            raise exceptions.AuthenticationFailed("Invalid authorization header.")

        supabase_url = os.getenv("SUPABASE_URL", "").rstrip("/")
        if not supabase_url:
            raise exceptions.AuthenticationFailed("Supabase is not configured.")

        try:
            jwks_url = f"{supabase_url}/auth/v1/.well-known/jwks.json"
            signing_key = jwt.PyJWKClient(jwks_url).get_signing_key_from_jwt(
                header[1].decode("utf-8")
            )
            claims = jwt.decode(
                header[1].decode("utf-8"),
                signing_key.key,
                algorithms=["RS256", "ES256"],
                audience=os.getenv("SUPABASE_JWT_AUDIENCE", "authenticated"),
                issuer=os.getenv("SUPABASE_JWT_ISSUER", f"{supabase_url}/auth/v1"),
            )
        except (jwt.PyJWTError, UnicodeDecodeError) as exc:
            raise exceptions.AuthenticationFailed("Invalid or expired access token.") from exc

        user_id = claims.get("sub")
        if not user_id:
            raise exceptions.AuthenticationFailed("Token has no subject.")

        try:
            profile, _ = Profile.objects.get_or_create(
                supabase_user_id=user_id,
                defaults={"role": Profile.Role.CUSTOMER},
            )
        except (Profile.DoesNotExist, ValueError) as exc:
            raise exceptions.AuthenticationFailed(
                "Unable to create or load the application profile."
            ) from exc

        return SupabaseUser(supabase_user_id=user_id, profile=profile), claims

    def authenticate_header(self, request):
        return 'Bearer realm="api"'
