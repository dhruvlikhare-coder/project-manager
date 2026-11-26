from enum import Enum

from beanie import Document


class Role(str, Enum):
    admin = "admin"
    professor = "professor"
    ta = "ta"
    student = "student"


class User(Document):
    name: str
    email: str
    password: str  # hashed
    role: Role
    is_active: bool = True

    class Settings:
        name = "users"
