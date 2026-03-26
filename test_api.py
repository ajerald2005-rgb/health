import urllib.request, json, sys
BASE='http://localhost:5000/api'

def get(path):
    try:
        with urllib.request.urlopen(BASE+path) as r:
            print('GET', path, '->', r.status)
            print(json.dumps(json.load(r), indent=2))
    except Exception as e:
        print('GET error', path, e)

def post(path, data):
    try:
        data_bytes = json.dumps(data).encode('utf-8')
        req = urllib.request.Request(BASE+path, data=data_bytes, headers={'Content-Type':'application/json'})
        with urllib.request.urlopen(req) as r:
            print('POST', path, '->', r.status)
            print(json.dumps(json.load(r), indent=2))
    except Exception as e:
        print('POST error', path, e)

if __name__ == '__main__':
    print('Starting API smoke test')
    get('/summary')
    get('/records')
    sample = {'steps':1234,'heart_rate':68,'sleep':7.5,'calories':210,'weight':72,'height':172,'bmi':24.3}
    post('/add', sample)
    get('/summary')
    get('/records')
    print('Done')
