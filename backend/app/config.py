from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "MedicalAI Platform"
    APP_ENV: str = "development"
    DEBUG: bool = True

    # JWT
    SECRET_KEY: str = "supersecretkey_change_this_in_production_32chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # PostgreSQL
    DATABASE_URL: str = "postgresql+asyncpg://medai_user:medai_pass@localhost:5432/medai_db"

    # MongoDB
    MONGO_URL: str = "mongodb://localhost:27017"
    MONGO_DB: str = "medai_results"

    # ML Model Paths
    IMAGE_MODEL_PATH: str = "models/image_model.h5"
    SYMPTOM_MODEL_PATH: str = "models/symptom_model.pkl"
    LAB_MODEL_PATH: str = "models/lab_model.pkl"
    # Brain tumor (Keras directory format)
    BRAIN_TUMOR_MODEL_PATH: str = "app/models/best_densenet_brain_tumor.keras.dir"
    # ECG (Keras .keras file)
    ECG_MODEL_PATH: str = "app/models/best_ecg_model.keras.dir"
    # TB (single-file Keras model)
    # The `tb_densenet121_final1.keras` directory in this repo is incomplete
    # (missing model.weights.h5), so default to the working single-file export.
    TB_MODEL_PATH: str = "app/models/tb_densenet121_final.keras"
    TB_SIGMOID_THRESHOLD: float = 0.4
    TB_POSITIVE_LABEL: str = "Tuberculosis"

    # OpenAI
    GEMINI_API_KEY: str | None = None

    # CORS
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
