
import requests
import json

def test_map_data():
    try:
        response = requests.get("http://localhost:8000/map-data")
        if response.status_code == 200:
            data = response.json()
            print(f"Total districts: {len(data)}")
            
            # Check source distribution
            sources = {}
            states = {}
            for item in data[:10]:
                print(f"{item['state']} | {item['district']} | {item['data_source']}")
            
            for item in data:
                sources[item['data_source']] = sources.get(item['data_source'], 0) + 1
                states[item['state']] = states.get(item['state'], 0) + 1
            
            print("\nData Sources:")
            print(json.dumps(sources, indent=2))
            
            print("\nStates covered:")
            print(json.dumps(states, indent=2))
            
        else:
            print(f"Error: {response.status_code}")
            print(response.text)
    except Exception as e:
        print(f"Connection failed: {e}")

if __name__ == "__main__":
    test_map_data()
