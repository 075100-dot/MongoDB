// Run after prepare.js, or against the existing Atlas database.
const d = db.getSiblingDB("bdma_075100_electronics");
// Q1: Find high-quantity sold orders
print("Q1");
printjson(d.sales.aggregate([
  {
    "$match": {
      "status": "sold",
      "sale.quantity": {
        "$gte": 3
      }
    }
  },
  {
    "$project": {
      "_id": 0,
      "saleId": 1,
      "productId": 1,
      "sale.quantity": 1,
      "sale.unitPrice": 1
    }
  },
  {
    "$sort": {
      "sale.quantity": -1,
      "saleId": 1
    }
  },
  {
    "$limit": 5
  }
]).toArray());

// Q2: Count sold and returned orders
print("Q2");
printjson(d.sales.aggregate([
  {
    "$group": {
      "_id": "$status",
      "orders": {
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

// Q3: Product category revenue and units
print("Q3");
printjson(d.sales.aggregate([
  {
    "$match": {
      "status": "sold"
    }
  },
  {
    "$lookup": {
      "from": "products",
      "localField": "productId",
      "foreignField": "_id",
      "as": "product"
    }
  },
  {
    "$unwind": "$product"
  },
  {
    "$group": {
      "_id": "$product.category",
      "orders": {
        "$sum": 1
      },
      "units": {
        "$sum": "$sale.quantity"
      },
      "revenue": {
        "$sum": {
          "$multiply": [
            "$sale.quantity",
            "$sale.unitPrice"
          ]
        }
      }
    }
  },
  {
    "$sort": {
      "revenue": -1,
      "_id": 1
    }
  }
]).toArray());

// Q4: Channel comparison
print("Q4");
printjson(d.sales.aggregate([
  {
    "$match": {
      "status": "sold"
    }
  },
  {
    "$group": {
      "_id": "$channel",
      "orders": {
        "$sum": 1
      },
      "revenue": {
        "$sum": {
          "$multiply": [
            "$sale.quantity",
            "$sale.unitPrice"
          ]
        }
      }
    }
  },
  {
    "$project": {
      "orders": 1,
      "revenue": 1,
      "avgValue": {
        "$round": [
          {
            "$divide": [
              "$revenue",
              "$orders"
            ]
          },
          2
        ]
      }
    }
  },
  {
    "$sort": {
      "revenue": -1,
      "_id": 1
    }
  }
]).toArray());

// Q5: Check for broken product references
print("Q5");
printjson(d.sales.aggregate([
  {
    "$lookup": {
      "from": "products",
      "localField": "productId",
      "foreignField": "_id",
      "as": "product"
    }
  },
  {
    "$match": {
      "product": {
        "$size": 0
      }
    }
  },
  {
    "$count": "orphanCount"
  }
]).toArray());

// Q6: direct find and count
printjson(d.sales.find({status:"sold","sale.quantity":{$gte:3}},
 {_id:0,saleId:1,productId:1,"sale.quantity":1,"sale.unitPrice":1})
 .sort({"sale.quantity":-1,saleId:1}).limit(5).toArray());
print(d.sales.countDocuments({status:"sold"}));
