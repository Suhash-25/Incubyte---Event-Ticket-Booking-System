import argparse
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
import sys
from dotenv import load_dotenv
from sqlalchemy import delete

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
load_dotenv(BACKEND_DIR / ".env")

from app.database.session import SessionLocal
from app.models import Booking, Event, Payment

IST = timezone(timedelta(hours=5, minutes=30))


def _ist_future(days: int, hour: int, minute: int = 0) -> datetime:
    base = datetime.now(IST).replace(hour=hour, minute=minute, second=0, microsecond=0)
    return (base + timedelta(days=days)).astimezone(timezone.utc)


INDIAN_EVENTS = [
    {
        "event_code": "BLR-TECH-2026",
        "name": "Bengaluru Tech Summit",
        "venue": "BIEC Exhibition Centre, Tumkur Road",
        "city": "Bengaluru",
        "category": "Technology Conferences",
        "description": "India's flagship developer and AI engineering summit featuring keynote talks on distributed systems, cloud-native architecture, and applied generative AI.",
        "image_url": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Karnataka Digital Innovation Forum",
        "is_featured": True,
        "is_trending": True,
        "event_datetime": _ist_future(8, 10, 0),
        "ticket_price": Decimal("2499.00"),
        "total_capacity": 350,
    },
    {
        "event_code": "GOA-MUS-2026",
        "name": "Goa Music Festival",
        "venue": "Vagator Hilltop Arena",
        "city": "Goa",
        "category": "Music Festivals",
        "description": "Three sunset-to-midnight stages of indie rock, electronic fusion, and coastal acoustic sets overlooking the Arabian Sea.",
        "image_url": "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Sunwave Live India",
        "is_featured": True,
        "is_trending": True,
        "event_datetime": _ist_future(12, 17, 30),
        "ticket_price": Decimal("1499.00"),
        "total_capacity": 500,
    },
    {
        "event_code": "MYS-CUL-2026",
        "name": "Mysuru Cultural Fest",
        "venue": "Kalamandira Heritage Auditorium",
        "city": "Mysuru",
        "category": "Cultural Festivals",
        "description": "An evening celebrating Carnatic classical ensembles, Bharatanatyam recitals, Yakshagana theatre, and artisanal crafts from Karnataka.",
        "image_url": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Mysuru Heritage Arts Council",
        "is_featured": True,
        "is_trending": False,
        "event_datetime": _ist_future(15, 18, 0),
        "ticket_price": Decimal("499.00"),
        "total_capacity": 220,
    },
    {
        "event_code": "MUM-COM-2026",
        "name": "Comedy Nights Live",
        "venue": "NCPA Tata Theatre, Nariman Point",
        "city": "Mumbai",
        "category": "Stand-up Comedy",
        "description": "Unfiltered observational comedy and crowd-work specials by top Indian stand-up headliners in an intimate theatre setting.",
        "image_url": "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Bombay Laugh Collective",
        "is_featured": False,
        "is_trending": True,
        "event_datetime": _ist_future(6, 20, 0),
        "ticket_price": Decimal("799.00"),
        "total_capacity": 180,
    },
    {
        "event_code": "HYD-FOOD-2026",
        "name": "Hyderabad Food Carnival",
        "venue": "Hitex Exhibition Grounds, Madhapur",
        "city": "Hyderabad",
        "category": "Food Festivals",
        "description": "Over 80 curated culinary stalls showcasing Nizami biryani, regional street food, craft coffee roasters, and live chef masterclasses.",
        "image_url": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Deccan Culinary Guild",
        "is_featured": False,
        "is_trending": True,
        "event_datetime": _ist_future(10, 12, 0),
        "ticket_price": Decimal("299.00"),
        "total_capacity": 400,
    },
    {
        "event_code": "PUN-DEV-2026",
        "name": "Pune Developer Conference",
        "venue": "JW Marriott Convention Hall, Senapati Bapat Road",
        "city": "Pune",
        "category": "Workshops",
        "description": "Hands-on engineering workshops covering Python FastAPI performance, PostgreSQL indexing, React architecture, and production observability.",
        "image_url": "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Pune Software Craft Community",
        "is_featured": False,
        "is_trending": False,
        "event_datetime": _ist_future(18, 9, 30),
        "ticket_price": Decimal("999.00"),
        "total_capacity": 140,
    },
    {
        "event_code": "DEL-STR-2026",
        "name": "Startup Founders Meetup",
        "venue": "India Habitat Centre, Lodhi Road",
        "city": "Delhi",
        "category": "Startup and Entrepreneurship Events",
        "description": "Fireside chats with SaaS founders, seed-stage investor office hours, and curated product demos from emerging Indian startups.",
        "image_url": "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1200&q=80",
        "organizer": "NCR Founders Network",
        "is_featured": False,
        "is_trending": True,
        "event_datetime": _ist_future(14, 16, 0),
        "ticket_price": Decimal("1499.00"),
        "total_capacity": 160,
    },
    {
        "event_code": "CHE-RAG-2026",
        "name": "Raga & Rhythm",
        "venue": "The Music Academy, TTK Road",
        "city": "Chennai",
        "category": "Art and Theatre",
        "description": "A soul-stirring symphony blending classical ragas, percussion ensembles, and contemporary stage lighting in Chennai's iconic concert hall.",
        "image_url": "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Madras Sabhas Collective",
        "is_featured": False,
        "is_trending": False,
        "event_datetime": _ist_future(21, 18, 30),
        "ticket_price": Decimal("799.00"),
        "total_capacity": 260,
    },
    {
        "event_code": "KOC-IND-2026",
        "name": "Indie Music Nights",
        "venue": "Bolgatty Palace Lawns",
        "city": "Kochi",
        "category": "Music Festivals",
        "description": "Waterfront indie bands and Malayalam-English fusion artists performing live under the stars at Bolgatty Island.",
        "image_url": "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Malabar Sound Collective",
        "is_featured": False,
        "is_trending": False,
        "event_datetime": _ist_future(24, 18, 0),
        "ticket_price": Decimal("499.00"),
        "total_capacity": 300,
    },
    {
        "event_code": "JAI-SPT-2026",
        "name": "India Innovation Conclave",
        "venue": "Jaipur Exhibition & Convention Centre",
        "city": "Jaipur",
        "category": "Educational Events",
        "description": "Executive leadership summit uniting researchers, deep-tech builders, and university innovators across India's growing technology corridors.",
        "image_url": "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80",
        "organizer": "Rajasthan Future Labs",
        "is_featured": False,
        "is_trending": False,
        "event_datetime": _ist_future(28, 10, 0),
        "ticket_price": Decimal("4999.00"),
        "total_capacity": 120,
    },
]


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed Indian sample events into PostgreSQL.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Clear existing demo payments, bookings, and events before seeding.",
    )
    args = parser.parse_args()

    db = SessionLocal()
    try:
        if args.reset:
            db.execute(delete(Payment))
            db.execute(delete(Booking))
            db.execute(delete(Event))
            db.commit()

        created = 0
        for item in INDIAN_EVENTS:
            existing = db.query(Event).filter(Event.event_code == item["event_code"]).first()
            if existing is None:
                db.add(Event(**item, available_seats=item["total_capacity"]))
                created += 1
        db.commit()
        print(f"Seeded {created} Indian sample events (total catalogue: {len(INDIAN_EVENTS)}).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
