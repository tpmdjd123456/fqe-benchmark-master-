import requests
import subprocess
import json

drillbits = 1

drill_container = ['drill-compose_drillbit_' + str(i) for i in range(1, drillbits + 1)]
results = [subprocess.run(["docker", "inspect", i], capture_output=True, text=True) for i in drill_container]
results_json = [json.loads(result.stdout) for result in results]
ports = [result_json[0]['NetworkSettings']['Ports']['8047/tcp'][0]['HostPort'] for result_json in results_json]

url = ['http://localhost:{}/storage/postgres.json'.format(i) for i in ports]
headers = {'Content-Type': 'application/json'}
data = {
    'name': 'postgres',
    'config': {
        'type': 'jdbc',
        'enabled': True,
        'driver': 'org.postgresql.Driver',
        'url': 'jdbc:postgresql://172.17.0.1:5432/db1',
        'username': 'postgres',
        'password': '123456',
        'authMode': 'SHARED_USER',
        'writerBatchSize': 100000,
        'enabled': True

    }
}

response = [requests.post(url_i, json=data, headers=headers) for url_i in url]
print([result_json[0]['NetworkSettings']['Ports']['31010/tcp'][0]['HostPort'] for result_json in results_json])
print([result_json[0]['NetworkSettings']['Ports']['8047/tcp'][0]['HostPort'] for result_json in results_json])
print(response)

data2 = {
    'name': 'mysql',
    'config': {
        'type': 'jdbc',
        'enabled': True,
        'driver': 'com.mysql.jdbc.Driver',
        'url': 'jdbc:mysql://172.17.0.1:3306/db1?useSSL=false',
        'username': 'mysql',
        'password': '123456',
        'authMode': 'SHARED_USER',
        'writerBatchSize': 100000,
        'enabled': True

    }
}

data3 = {
    'name': 'mariadb',
    'config': {
        'type': 'jdbc',
        'enabled': True,
        'driver': 'com.mysql.jdbc.Driver',
        'url': 'jdbc:mysql://172.17.0.1:3307/db1?useSSL=false',
        'username': 'mariadb',
        'password': '123456',
        'authMode': 'SHARED_USER',
        'writerBatchSize': 100000,
        'enabled': True

    }
}

response = [requests.post(url_i, json=data2, headers=headers) for url_i in url]
response2 = [requests.post(url_i, json=data3, headers=headers) for url_i in url]

print(response)
print(response2)