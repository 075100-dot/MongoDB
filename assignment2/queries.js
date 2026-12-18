// Run after prepare.js, or against the existing Atlas database.
const d = db.getSiblingDB("bdma_075100_hotel");
// Q1: Reconcile November booking outcomes
print("Q1");
printjson(d.bookings.aggregate([
  {
    "$match": {
      "stayDate": {
        "$gte": "2026-11-01",
        "$lte": "2026-11-30"
      }
    }
  },
  {
    "$group": {
      "_id": "$status",
      "bookings": {
        "$sum": 1
      }
    }
  },
  {
    "$sort": {
      "_id": 1
    }
  }
]).toArray());

// Q2: Compare cancellation rate by booking channel
print("Q2");
printjson(d.bookings.aggregate([
  {
    "$match": {
      "stayDate": {
        "$gte": "2026-11-01",
        "$lte": "2026-11-30"
      }
    }
  },
  {
    "$group": {
      "_id": "$channel",
      "bookings": {
        "$sum": 1
      },
      "cancelled": {
        "$sum": {
          "$cond": [
            {
              "$eq": [
                "$status",
                "cancelled"
              ]
            },
            1,
            0
          ]
        }
      }
    }
  },
  {
    "$match": {
      "bookings": {
        "$gte": 30
      }
    }
  },
  {
    "$set": {
      "rate": {
        "$round": [
          {
            "$multiply": [
              100,
              {
                "$divide": [
                  "$cancelled",
                  "$bookings"
                ]
              }
            ]
          },
          2
        ]
      }
    }
  },
  {
    "$sort": {
      "rate": -1,
      "_id": 1
    }
  }
]).toArray());

// Q3: Room-night occupancy and realized revenue by room type
print("Q3");
printjson(d.bookings.aggregate([
  {
    "$match": {
      "stayDate": {
        "$gte": "2026-11-01",
        "$lte": "2026-11-30"
      }
    }
  },
  {
    "$group": {
      "_id": "$roomType",
      "bookings": {
        "$sum": 1
      },
      "stayed": {
        "$sum": {
          "$cond": [
            {
              "$eq": [
                "$status",
                "stayed"
              ]
            },
            1,
            0
          ]
        }
      },
      "revenue": {
        "$sum": {
          "$cond": [
            {
              "$eq": [
                "$status",
                "stayed"
              ]
            },
            "$nightlyRate",
            0
          ]
        }
      }
    }
  },
  {
    "$lookup": {
      "from": "room_types",
      "localField": "_id",
      "foreignField": "_id",
      "as": "room"
    }
  },
  {
    "$unwind": "$room"
  },
  {
    "$project": {
      "_id": 0,
      "room": "$room.label",
      "bookings": 1,
      "stayed": 1,
      "revenue": 1,
      "available": {
        "$multiply": [
          "$room.rooms",
          30
        ]
      },
      "occupancy": {
        "$round": [
          {
            "$multiply": [
              100,
              {
                "$divide": [
                  "$stayed",
                  {
                    "$multiply": [
                      "$room.rooms",
                      30
                    ]
                  }
                ]
              }
            ]
          },
          2
        ]
      }
    }
  },
  {
    "$sort": {
      "occupancy": -1,
      "room": 1
    }
  }
]).toArray());

// Q4: Check that nightly occupancy never exceeds rooms
print("Q4");
printjson(d.bookings.aggregate([
  {
    "$match": {
      "status": "stayed"
    }
  },
  {
    "$group": {
      "_id": {
        "type": "$roomType",
        "date": "$stayDate"
      },
      "used": {
        "$sum": 1
      }
    }
  },
  {
    "$lookup": {
      "from": "room_types",
      "localField": "_id.type",
      "foreignField": "_id",
      "as": "room"
    }
  },
  {
    "$unwind": "$room"
  },
  {
    "$match": {
      "$expr": {
        "$gt": [
          "$used",
          "$room.rooms"
        ]
      }
    }
  },
  {
    "$count": "violations"
  }
]).toArray());

// Q5: Check revenue totals across booking channels
print("Q5");
printjson(d.bookings.aggregate([
  {
    "$match": {
      "status": "stayed"
    }
  },
  {
    "$group": {
      "_id": "$channel",
      "stayed": {
        "$sum": 1
      },
      "revenue": {
        "$sum": "$nightlyRate"
      }
    }
  },
  {
    "$sort": {
      "_id": 1
    }
  }
]).toArray());
