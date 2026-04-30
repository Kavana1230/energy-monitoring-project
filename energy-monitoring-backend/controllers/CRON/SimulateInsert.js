const { connection } = require("../../config/dbSql");

exports.SimulateInsert = () => {
  console.log("🧪 Simulated sequential insert started...");

  const machines = [
    { id: 1, name: "Press Brake 150T" },
    { id: 2, name: "Press Brake 35T" },
    { id: 3, name: "Paint Booth Blue" },
    { id: 4, name: "Power Press 160T" },
    { id: 5, name: "Paint Booth yellow" },
    { id: 6, name: "Power Press 80T" },
    { id: 7, name: "Shearing M/c" },
    { id: 8, name: "Generator 250 KVA" },
    { id: 9, name: "Wire Cutting M/c" }
  ];

  setInterval(() => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const time = now.toTimeString().split(" ")[0];

    machines.forEach((machine) => {
      ["Kwh", "Kw", "Pf"].forEach((tag) => {
        const value = tag === "Pf"
          ? parseFloat((0.85 + Math.random() * 0.15).toFixed(2))
          : parseFloat((Math.random() * 100 + 50).toFixed(2));

        const json = JSON.stringify({
          Type: "METER",
          ID: machine.id,
          MACHINE_NAME: machine.name,
          DATE: date,
          TIME: time,
          SL_ID: "1",
          [tag]: value.toString()
        });

        const insertQuery = `
          INSERT INTO resulttable 
          (AssetId, ProtocolId, TagId, SlaveId, TagCategory, TagName, Value, Date, Time, JsonData)
          VALUES (?, 1, 101, 1, '4', ?, ?, ?, ?, ?)
        `;

        connection.query(
          insertQuery,
          [machine.id, tag, value, date, time, json],
          (err) => {
            if (err) console.error("❌ Simulated insert error:", err.message);
            else console.log(`✅ Inserted ${tag} for ${machine.name}`);
          }
        );
      });
    });

    console.log("🚀 Batch insert completed at", time);
  }, 80000); // ⏱️ every 60 seconds
};
