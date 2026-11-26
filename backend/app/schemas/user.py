from pydantic import BaseModel, EmailStr

from app.models.user import Role


class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Role = Role.student


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: Role
    is_active: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
