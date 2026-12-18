// Run in this folder against an EMPTY demonstration database.
const fs = require("fs");
const d = db.getSiblingDB("bdma_075100_hotel");
if (d.getCollectionNames().length) throw new Error("Use an empty database for reproduction. Existing Atlas data is already loaded.");
const read = f => JSON.parse(fs.readFileSync(f,"utf8"));
d.room_types.insertMany(read("reference.json"));
d.raw.insertMany(read("raw.json"));
d.bookings.insertMany(read("clean.json"));
printjson({raw:d.raw.countDocuments({}),clean:d.bookings.countDocuments({}),reference:d.room_types.countDocuments({})});
