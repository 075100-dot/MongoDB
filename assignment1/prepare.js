// Run in this folder against an EMPTY demonstration database.
const fs = require("fs");
const d = db.getSiblingDB("bdma_075100_electronics");
if (d.getCollectionNames().length) throw new Error("Use an empty database for reproduction. Existing Atlas data is already loaded.");
const read = f => JSON.parse(fs.readFileSync(f,"utf8"));
d.products.insertMany(read("reference.json"));
d.raw.insertMany(read("raw.json"));
d.sales.insertMany(read("clean.json"));
printjson({raw:d.raw.countDocuments({}),clean:d.sales.countDocuments({}),reference:d.products.countDocuments({})});
