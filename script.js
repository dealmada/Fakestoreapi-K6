import http from 'k6/http'
import { check, sleep } from 'k6'
import { SharedArray } from 'k6/data';

// Carga CSV
const users = new SharedArray('usu', function () {
  return open('./CargaDatos.csv')
    .split('\n')
    .slice(1)
    .filter(line => line.trim() !== '')
	.map(line => {
      const [username, password] = line.split(',');
      return { 
        username: username.trim(),
        password: password.trim()
      };
	});
});

// Configuración Escenario Login
export const options = {
  scenarios: {
    login: {
      executor: 'constant-arrival-rate',
      rate: 20,
      timeUnit: '1s',
      duration: '1m', 
      preAllocatedVUs: 30,
      maxVUs: 50,
    },
  },
  thresholds: {
	http_req_duration: ['p(95)<1500'], // 95% de requests < 1.5s
	http_req_failed: ['rate<0.03'],   // errores < 3%
  },
};


export default function () {
  // Usuario Aleatorio
  const u = users[Math.floor(Math.random() * users.length)];

  const data = JSON.stringify({
    username: u.username,
    password: u.password,
  });
  
  const params = {
    headers: { 'Content-Type': 'application/json' },
    timeout: '60s',
  };
  
  const res = http.post('https://fakestoreapi.com/auth/login', data, params);
  
  //console.log(`Response for user ${u.username} - ${u.password}: ${res.status}`);

  check(res, {
	'status 200': (r) => r.status === 200,
	'respuesta rápida (<1.5s)': (r) => r.timings.duration < 1500,
  });
  sleep(0.1);
}
