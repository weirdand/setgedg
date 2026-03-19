from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from app.core.database import get_db
from app.core.security import verify_password, create_access_token, get_password_hash
from app.models.user import User
from app.schemas.user import UserCreate, UserResponse, Token
from app.api.deps import get_current_active_user
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["authentication"])

@router.get("/register")
def register_get(
    username: str,
    email: str,
    password: str,
    db: Session = Depends(get_db)
):
    logger.info(f"GET /register called with username={username}, email={email}")
    
    try:
        # Проверяем длину пароля
        if len(password) < 3:
            raise HTTPException(
                status_code=400,
                detail="Password too short (min 3 characters)"
            )
        
        # Проверяем, существует ли пользователь
        db_user = db.query(User).filter(
            (User.username == username) | (User.email == email)
        ).first()
        
        if db_user:
            logger.warning(f"User already exists: {username}")
            raise HTTPException(
                status_code=400,
                detail="Username or email already registered"
            )
        
        # Создаем нового пользователя
        logger.info(f"Hashing password for {username}")
        hashed_password = get_password_hash(password)
        logger.info(f"Password hashed successfully")
        
        db_user = User(
            email=email,
            username=username,
            hashed_password=hashed_password,
            is_active=True
        )
        
        db.add(db_user)
        db.commit()
        logger.info(f"User {username} committed to database")
        
        db.refresh(db_user)
        logger.info(f"User {username} refreshed from database")
        
        return {
            "id": db_user.id,
            "username": db_user.username,
            "email": db_user.email,
            "is_active": db_user.is_active,
            "message": "User created successfully"
        }
        
    except HTTPException:
        # Пробрасываем HTTP исключения дальше
        raise
    except SQLAlchemyError as e:
        logger.error(f"Database error: {str(e)}")
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Database error: {str(e)}"
        )
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}", exc_info=True)
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Internal server error: {str(e)}"
        )

@router.post("/register", response_model=UserResponse)
def register_post(user: UserCreate, db: Session = Depends(get_db)):
    # Проверяем длину пароля
    if len(user.password) < 3:
        raise HTTPException(
            status_code=400,
            detail="Password too short (min 3 characters)"
        )
    
    db_user = db.query(User).filter(
        (User.username == user.username) | (User.email == user.email)
    ).first()
    if db_user:
        raise HTTPException(
            status_code=400,
            detail="Username or email already registered"
        )
    
    hashed_password = get_password_hash(user.password)
    db_user = User(
        email=user.email,
        username=user.username,
        hashed_password=hashed_password,
        is_active=True
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@router.get("/login")
def login_get(
    username: str,
    password: str,
    db: Session = Depends(get_db)
):
    # Проверяем длину пароля
    if len(password) < 3:
        raise HTTPException(
            status_code=400,
            detail="Password too short"
        )
    
    user = db.query(User).filter(User.username == username).first()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/login", response_model=Token)
def login_post(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
def get_current_user_info(
    current_user: User = Depends(get_current_active_user)
):
    return current_user
