const fs = require('fs');

const envContent = fs.readFileSync('.env', 'utf8');
const env = {};
for (const line of fs.readFileSync('.env', 'utf8').split('\n')) {
  const [k, ...v] = line.split('=');
  if (k && v.length) env[k.trim()] = v.join('=').trim();
}

const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseKey) { console.log('ERROR: No SUPABASE_SERVICE_ROLE_KEY in .env'); process.exit(1); }
console.log('SUPABASE_SERVICE_ROLE_KEY loaded, length:', supabaseKey.length);

const supabase = require('@supabase/supabase-js').createClient('https://eeucibagtlkpgfbjmbgw.supabase.co', supabaseKey);

async function uploadFile(localPath, storagePath) {
  const fileBuffer = require('fs').readFileSync(localPath);
  const { data, error } = await supabase.storage.from('products').upload(storagePath, fs.readFileSync(localPath), {
    contentType: 'application/pdf',
    upsert: true
  });
  if (error) { console.error('Upload error:', error); return false; }
  console.log('Uploaded:', storagePath);
  return true;
}

async function main() {
  console.log('Uploading 2000 Worksheets...');
  await uploadFile('C:/Users/LENOVO/Downloads/2000 Worksheets Final1.pdf', 'products/2000-worksheets-final.pdf');
  console.log('Uploading 300 Numbers...');
  await uploadFile('C:/Users/LENOVO/Downloads/300 Numbers and Counting Final.pdf', 'products/300-numbers-counting.pdf');
  console.log('Uploads complete');
}

main().catch(e => console.error('Upload error:', e));