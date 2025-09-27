#!/usr/bin/env python3

import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
import hashlib
from datetime import datetime, timezone
import uuid

# Simple password hashing (for demo purposes)
def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

async def seed_database():
    # Connect to MongoDB
    mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ.get('DB_NAME', 'test_database')]
    
    # Clear existing users
    await db.users.delete_many({})
    
    # Demo users
    demo_users = [
        {
            "id": str(uuid.uuid4()),
            "email": "employee@company.com",
            "name": "John Employee",
            "role": "employee",
            "location": "Bangalore",
            "shift": "10:00-19:30",
            "manager_id": None,
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "hashed_password": pwd_context.hash("password123")
        },
        {
            "id": str(uuid.uuid4()),
            "email": "manager@company.com", 
            "name": "Sarah Manager",
            "role": "manager",
            "location": "Noida",
            "shift": "14:00-23:30",
            "manager_id": None,
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "hashed_password": pwd_context.hash("password123")
        },
        {
            "id": str(uuid.uuid4()),
            "email": "admin@company.com",
            "name": "Admin User", 
            "role": "admin",
            "location": "Remote",
            "shift": "18:00-04:30",
            "manager_id": None,
            "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "hashed_password": pwd_context.hash("password123")
        }
    ]
    
    # Insert demo users
    await db.users.insert_many(demo_users)
    print(f"✅ Seeded {len(demo_users)} demo users")
    
    # Set employee's manager
    employee = demo_users[0]
    manager = demo_users[1]
    await db.users.update_one(
        {"id": employee["id"]}, 
        {"$set": {"manager_id": manager["id"]}}
    )
    print("✅ Set up manager relationship")
    
    client.close()
    print("✅ Database seeding completed!")

if __name__ == "__main__":
    # Load environment variables
    from pathlib import Path
    from dotenv import load_dotenv
    
    ROOT_DIR = Path(__file__).parent
    load_dotenv(ROOT_DIR / '.env')
    
    asyncio.run(seed_database())