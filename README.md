## Smart Evacuation Website (Java + Spring Boot)

### What you get
- Interactive **grid editor** in the browser (walls, fire, erase, set Start/Exit)
- Run **BFS**, **DFS**, and **A\*** from the UI and compare results
- A* uses:
  - \(f(n)=g(n)+h(n)\)
  - \(h(n)\) = Manhattan distance
  - \(g(n)\) = step cost + **fire cost** + **proximity (smoke/heat) cost**

### Run

```bash
cd "/Users/pruthvisamane/Desktop/SmartEvacuationWeb"
mvn spring-boot:run
```

Then open `http://localhost:8080` in your browser.

