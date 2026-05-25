import axios from 'axios';
import { spawn } from 'child_process';
import path from 'path';

const backendProcess = spawn('node', ['server.js'], { cwd: './backend', stdio: 'pipe' });

let backendOutput = '';
backendProcess.stdout.on('data', (data) => {
  const str = data.toString();
  backendOutput += str;
  // console.log("BACKEND:", str.trim());
});
backendProcess.stderr.on('data', (data) => {
  const str = data.toString();
  backendOutput += str;
  // console.log("BACKEND ERR:", str.trim());
});

setTimeout(async () => {
  try {
    console.log("Creating candidate...");
    const res = await axios.post('http://localhost:3000/api/candidate/create-empty', {});
    const token = res.headers['set-cookie'][0].split(';')[0].split('=')[1];
    
    console.log("Getting jobs...");
    const jobs = await axios.get('http://localhost:3000/api/candidate/all-jobs', {
      headers: { Cookie: `token=${token}` }
    });
    
    if (jobs.data.data.length === 0) {
      console.log("No jobs found");
    } else {
      const jobId = jobs.data.data[0]._id;
      console.log("Applying to job:", jobId);

      const applyRes = await axios.post('http://localhost:3000/api/candidate/apply', {
        internshipId: jobId
      }, {
        headers: { Cookie: `token=${token}` }
      });
      console.log("Success:", applyRes.data);
    }
  } catch (e) {
    console.log("API Error:", e.response ? e.response.data : e.message);
    if(e.response && e.response.data) {
        console.log("Backend Error from response:", e.response.data);
    }
  }
  
  backendProcess.kill();
  console.log("Backend Logs:", backendOutput.substring(backendOutput.length - 2000));
  process.exit(0);
}, 3000);
