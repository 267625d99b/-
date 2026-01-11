const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'fleet_management',
  user: 'postgres',
  password: 'Aa123456'
});

async function test() {
  try {
    const res = await pool.query('SELECT * FROM users WHERE username = $1', ['2414239299']);
    console.log('User found:', res.rows[0]?.username);
    console.log('Stored hash:', res.rows[0]?.password);
    
    const match = await bcrypt.compare('@Aa123456', res.rows[0]?.password || '');
    console.log('Password match:', match);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    pool.end();
  }
}

test();
