from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, time, date
from enum import Enum
import jwt
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
SECRET_KEY = "timesheet_secret_key_change_in_production"
ALGORITHM = "HS256"

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(plain_password, hashed_password):
    return hash_password(plain_password) == hashed_password

# Enums
class LocationEnum(str, Enum):
    BANGALORE = "Bangalore"
    NOIDA = "Noida" 
    REMOTE = "Remote"

class ShiftEnum(str, Enum):
    MORNING = "10:00-19:30"  # 10 am to 7:30 pm
    AFTERNOON = "14:00-23:30"  # 2 pm to 11:30 pm
    NIGHT = "18:00-04:30"  # 6 pm to 4:30 am

class RoleEnum(str, Enum):
    EMPLOYEE = "employee"
    MANAGER = "manager"
    ADMIN = "admin"

# Helper functions
def prepare_for_mongo(data):
    if isinstance(data.get('date'), date):
        data['date'] = data['date'].isoformat()
    if isinstance(data.get('created_at'), datetime):
        data['created_at'] = data['created_at'].isoformat()
    if isinstance(data.get('updated_at'), datetime):
        data['updated_at'] = data['updated_at'].isoformat()
    return data

def parse_from_mongo(item):
    if isinstance(item.get('date'), str):
        item['date'] = datetime.fromisoformat(item['date']).date()
    if isinstance(item.get('created_at'), str):
        item['created_at'] = datetime.fromisoformat(item['created_at'])
    if isinstance(item.get('updated_at'), str):
        item['updated_at'] = datetime.fromisoformat(item['updated_at'])
    return item

def create_access_token(data: dict):
    to_encode = data.copy()
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_password_hash(password):
    return hash_password(password)

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    role: RoleEnum
    location: LocationEnum
    shift: ShiftEnum
    manager_id: Optional[str] = None
    azure_id: Optional[str] = None  # For future Azure AD integration
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: str
    name: str
    password: str
    role: RoleEnum = RoleEnum.EMPLOYEE
    location: LocationEnum
    shift: ShiftEnum
    manager_id: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: RoleEnum
    location: LocationEnum
    shift: ShiftEnum
    manager_id: Optional[str] = None
    is_active: bool

class TimesheetEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    date: date
    start_time: str
    end_time: str
    work_description: str
    rocks_epic: str
    delivery_manager: str
    location: LocationEnum
    shift: ShiftEnum
    hours_worked: float
    is_approved: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TimesheetCreate(BaseModel):
    date: date
    start_time: str
    end_time: str
    work_description: str
    rocks_epic: str
    delivery_manager: str

class TimesheetResponse(BaseModel):
    id: str
    user_id: str
    date: date
    start_time: str
    end_time: str
    work_description: str
    rocks_epic: str
    delivery_manager: str
    location: LocationEnum
    shift: ShiftEnum
    hours_worked: float
    is_approved: bool
    created_at: datetime
    updated_at: datetime

# Mock Azure DevOps ROCKS/EPICS
MOCK_ROCKS_EPICS = [
    "EPIC-001: User Authentication System",
    "EPIC-002: Dashboard Development",
    "EPIC-003: API Integration Layer",
    "EPIC-004: Mobile App Development",
    "EPIC-005: Performance Optimization",
    "ROCK-001: Database Schema Design",
    "ROCK-002: Security Implementation",
    "ROCK-003: UI/UX Improvements",
    "ROCK-004: Test Automation",
    "ROCK-005: DevOps Pipeline"
]

# Mock Delivery Managers
MOCK_DELIVERY_MANAGERS = [
    "Rajesh Kumar",
    "Priya Sharma", 
    "Amit Singh",
    "Sneha Patel",
    "Vikash Gupta"
]

# Authentication dependency
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

def detect_shift_from_time(current_time: datetime) -> ShiftEnum:
    """Auto-detect shift based on current login time"""
    hour = current_time.hour
    
    # Morning shift: 10 am to 7:30 pm
    if 8 <= hour < 14:
        return ShiftEnum.MORNING
    # Afternoon shift: 2 pm to 11:30 pm  
    elif 14 <= hour < 18:
        return ShiftEnum.AFTERNOON
    # Night shift: 6 pm to 4:30 am
    else:
        return ShiftEnum.NIGHT

def calculate_hours_worked(start_time: str, end_time: str) -> float:
    """Calculate hours worked between start and end time"""
    try:
        start = datetime.strptime(start_time, "%H:%M").time()
        end = datetime.strptime(end_time, "%H:%M").time()
        
        start_minutes = start.hour * 60 + start.minute
        end_minutes = end.hour * 60 + end.minute
        
        # Handle overnight shifts
        if end_minutes < start_minutes:
            end_minutes += 24 * 60
            
        total_minutes = end_minutes - start_minutes
        return round(total_minutes / 60, 2)
    except:
        return 0.0

# Routes
@api_router.post("/auth/register", response_model=UserResponse)
async def register_user(user: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    hashed_password = get_password_hash(user.password)
    
    # Create user
    user_dict = user.dict()
    del user_dict['password']
    user_obj = User(**user_dict)
    user_data = prepare_for_mongo(user_obj.dict())
    
    # Store hashed password separately
    user_data['hashed_password'] = hashed_password
    
    await db.users.insert_one(user_data)
    return UserResponse(**user_obj.dict())

@api_router.post("/auth/login")
async def login_user(user_login: UserLogin):
    # Find user
    user = await db.users.find_one({"email": user_login.email})
    if not user or not verify_password(user_login.password, user.get('hashed_password', '')):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not user.get('is_active', True):
        raise HTTPException(status_code=401, detail="Account is deactivated")
    
    # Create access token
    access_token = create_access_token(data={"sub": user["id"]})
    
    # Auto-detect shift based on login time
    detected_shift = detect_shift_from_time(datetime.now(timezone.utc))
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": UserResponse(**user),
        "detected_shift": detected_shift
    }

@api_router.get("/auth/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return UserResponse(**current_user.dict())

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(current_user: User = Depends(get_current_user)):
    if current_user.role not in [RoleEnum.MANAGER, RoleEnum.ADMIN]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    users = await db.users.find({"is_active": True}).to_list(1000)
    return [UserResponse(**user) for user in users]

@api_router.post("/timesheet", response_model=TimesheetResponse)
async def create_timesheet_entry(entry: TimesheetCreate, current_user: User = Depends(get_current_user)):
    # Calculate hours worked
    hours_worked = calculate_hours_worked(entry.start_time, entry.end_time)
    
    # Create timesheet entry
    timesheet_dict = entry.dict()
    timesheet_obj = TimesheetEntry(
        **timesheet_dict,
        user_id=current_user.id,
        location=current_user.location,
        shift=current_user.shift,
        hours_worked=hours_worked
    )
    
    timesheet_data = prepare_for_mongo(timesheet_obj.dict())
    await db.timesheets.insert_one(timesheet_data)
    
    return TimesheetResponse(**timesheet_obj.dict())

@api_router.get("/timesheet/my", response_model=List[TimesheetResponse])
async def get_my_timesheets(current_user: User = Depends(get_current_user)):
    timesheets = await db.timesheets.find({"user_id": current_user.id}).to_list(1000)
    return [TimesheetResponse(**parse_from_mongo(timesheet)) for timesheet in timesheets]

@api_router.get("/timesheet/team", response_model=List[TimesheetResponse])
async def get_team_timesheets(current_user: User = Depends(get_current_user)):
    if current_user.role == RoleEnum.EMPLOYEE:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    if current_user.role == RoleEnum.MANAGER:
        # Managers see their team's timesheets
        team_users = await db.users.find({"manager_id": current_user.id}).to_list(1000)
        user_ids = [user["id"] for user in team_users] + [current_user.id]
        timesheets = await db.timesheets.find({"user_id": {"$in": user_ids}}).to_list(1000)
    else:
        # Admins see all timesheets
        timesheets = await db.timesheets.find().to_list(1000)
    
    return [TimesheetResponse(**parse_from_mongo(timesheet)) for timesheet in timesheets]

@api_router.get("/rocks-epics")
async def get_rocks_epics():
    # Mock Azure DevOps integration - will be replaced with real API
    return {"rocks_epics": MOCK_ROCKS_EPICS}

@api_router.get("/delivery-managers")
async def get_delivery_managers():
    return {"delivery_managers": MOCK_DELIVERY_MANAGERS}

@api_router.patch("/timesheet/{timesheet_id}/approve")
async def approve_timesheet(timesheet_id: str, approval_data: dict, current_user: User = Depends(get_current_user)):
    if current_user.role == RoleEnum.EMPLOYEE:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    try:
        approved = approval_data.get('approved', True)
        result = await db.timesheets.update_one(
            {"id": timesheet_id},
            {"$set": {"is_approved": approved}}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Timesheet not found")
        
        return {"message": f"Timesheet {'approved' if approved else 'rejected'} successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to update timesheet status")

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    stats = {}
    
    if current_user.role == RoleEnum.EMPLOYEE:
        # Employee stats
        my_timesheets = await db.timesheets.find({"user_id": current_user.id}).to_list(1000)
        total_hours = sum(t.get('hours_worked', 0) for t in my_timesheets)
        pending_approvals = len([t for t in my_timesheets if not t.get('is_approved', False)])
        
        stats = {
            "total_entries": len(my_timesheets),
            "total_hours": total_hours,
            "pending_approvals": pending_approvals,
            "average_daily_hours": round(total_hours / max(len(my_timesheets), 1), 2)
        }
    
    elif current_user.role == RoleEnum.MANAGER:
        # Manager stats
        team_users = await db.users.find({"manager_id": current_user.id}).to_list(1000)
        user_ids = [user["id"] for user in team_users]
        team_timesheets = await db.timesheets.find({"user_id": {"$in": user_ids}}).to_list(1000)
        
        stats = {
            "team_size": len(team_users),
            "total_team_hours": sum(t.get('hours_worked', 0) for t in team_timesheets),
            "pending_approvals": len([t for t in team_timesheets if not t.get('is_approved', False)]),
            "active_projects": len(set(t.get('rocks_epic', '') for t in team_timesheets if t.get('rocks_epic')))
        }
    
    else:
        # Admin stats
        all_users = await db.users.find({"is_active": True}).to_list(1000)
        all_timesheets = await db.timesheets.find().to_list(1000)
        
        stats = {
            "total_users": len(all_users),
            "total_hours": sum(t.get('hours_worked', 0) for t in all_timesheets),
            "total_entries": len(all_timesheets),
            "locations": {
                "Bangalore": len([u for u in all_users if u.get('location') == 'Bangalore']),
                "Noida": len([u for u in all_users if u.get('location') == 'Noida']),
                "Remote": len([u for u in all_users if u.get('location') == 'Remote'])
            }
        }
    
    return {"stats": stats}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()