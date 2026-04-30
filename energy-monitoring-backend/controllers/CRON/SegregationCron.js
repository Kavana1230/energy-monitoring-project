const { connection } = require("../../config/dbSql");
const cron = require("node-cron");
const moment = require("moment-timezone");

exports.Segregation = () => {
  cron.schedule("*/1 * * * *", () => {
    console.log("⏱ Segregation started...");

    const query = `
      SELECT * FROM resulttable 
      WHERE CONCAT(Date, ' ', Time) >= (NOW() - INTERVAL 1 MINUTE)
    `;

    connection.query(query, (err, rows) => {
      if (err) {
        console.error("❌ Error fetching data:", err.message);
        return;
      }

      if (!rows.length) {
        console.log("⚠ No new data found.");
        return;
      }

      rows.forEach((row) => {
        const assetId = row.AssetId;

        const dateStr = moment(row.Date).format("YYYY-MM-DD");
        const timeStr = moment(row.Time, "HH:mm:ss").format("HH:mm:ss");
        const formattedTime = `${dateStr} ${timeStr}`;

        if (!moment(formattedTime, "YYYY-MM-DD HH:mm:ss", true).isValid()) {
          console.error(`❌ Invalid Date/Time found for row: ${row.Date} ${row.Time}`);
          return;
        }

        const getMeterIdQuery = `SELECT id FROM meter WHERE asset_id = ? LIMIT 1`;

        connection.query(getMeterIdQuery, [assetId], (meterErr, meterRes) => {
          if (meterErr || !meterRes.length) {
            console.error(`❌ Meter ID not found for AssetID ${assetId}`);
            return;
          }

          const meterId = meterRes[0].id;

          const insertQuery = `
            INSERT INTO segregation_data (met_id, time, value, tagname)
            VALUES (?, ?, ?, ?)
          `;

          connection.query(
            insertQuery,
            [meterId, formattedTime, row.Value, row.TagName],
            (insertErr, result) => {
              if (insertErr) {
                console.error("❌ Error inserting data:", insertErr.message);
              } else {
                console.log(`✅ Inserted ${row.TagName} = ${row.Value} for Meter ID ${meterId}`);
              }
            }
          );
        });
      });
    });
  });

  console.log("📅 Segregation cron job scheduled.");
};
