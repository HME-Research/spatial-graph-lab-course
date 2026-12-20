# Privacy and circulation in shared housing

Spatial Graph Lab · AD Skills Module

Toolkit `u493-ek-shared-circulation`

Can residents reach their bedrooms without walking through a neighbour’s room? The two houses test whether adding doors is enough or whether some rooms need a shared hall. Both designs keep their original footprint and floor area.

## Run the two designs

In Spatial Graph Lab, choose **Project > Upload toolkit (.zip)** and select the archive. If the toolkit is already active, go straight to **Project > Open toolkit design**. Choose an original layout and use the entrance listed below.

| Layout | Start for BFS | Original spaces | Original doors | Floor area |
| --- | --- | ---: | ---: | ---: |
| A · Shared housing | Entrance 4 | 10 | 9 | 216 m² |
| B · Courtyard housing | Entrance 1 | 19 | 21 | 567 m² |

1. Select the entrance in **Graph 2D**. Run **Analyse > Node > BFS Spatial Depth** to count the fewest doors to each room.
2. Run **Analyse > Network > Privacy Analysis**. A conflict means that every route to the destination passes through another private room. The analysis reports unreachable rooms separately.
3. Run **Transform > Partial Circulation Insertion**. Review the proposed changes. Choose **Apply** to update the plan or **Discard** to keep the original.
4. After applying the change, rerun both analyses from the same entrance. Reopen the original layout to repeat the test.

## Check the results

| Measure | A before | A after | B before | B after |
| --- | ---: | ---: | ---: | ---: |
| Independent access conflicts | 2 | 0 | 3 | 0 |
| Maximum depth in doors | 3 | 3 | 5 | 4 |
| Unreachable spaces | 0 | 0 | 0 | 0 |
| Shared hall area | 0 m² | 27 m² | 0 m² | 18 m² |
| Floor area | 216 m² | 216 m² | 567 m² | 567 m² |

**Design A.** Bedrooms 2 and 8 lack independent access. A new door from Kitchen 7 serves Bedroom 8. Hall 11 connects Living Room 5 to Bedroom 2. The route to Bedroom 2 still takes three doors but now avoids Bedroom 10.

**Design B.** Bedrooms 8, 9 and 17 lack independent access. Two new doors connect Study 6 to Bedrooms 8 and 9. Hall 20 connects Storage 13 to Bedroom 17. The shortest routes to Bedroom 17 still take four doors and cross a bedroom. The independent route takes five doors and depends on residents being able to walk through the store.

## Files and settings

- [Designs](designs/README.md) lists the original files and the five bedroom routes.
- [Functions](functions/README.md) lists the ten room types and their defaults. **Data > Table** shows each room’s name and settings.
- [Algorithms](algorithms/README.md) describes the three algorithms, their inputs and their limits.

## Local checks

For a repository installation, place the extracted folder at `toolkits/u493-ek-shared-circulation/`. Run these commands from the course repository root.

```sh
npm run check:toolkit -- -t u493-ek-shared-circulation
npm run typecheck
```

The standard check runs algorithms on the first available design. Use the steps above to check both layouts from their respective entrances.

## 한글 실행 안내

**Project > Open toolkit design**에서 변경 전 설계안을 연다. A는 4번 현관, B는 1번 현관을 선택한다. **BFS Spatial Depth**로 각 방까지 지나는 문의 최소 개수를 확인한 뒤 **Privacy Analysis**로 다른 사적 공간을 거쳐야만 들어갈 수 있는 방을 찾는다.

**Partial Circulation Insertion**의 미리보기를 확인하고 **Apply**로 변경을 적용한다. 같은 현관에서 두 분석을 다시 실행하면 A의 독립 출입 문제 2건과 B의 3건이 모두 사라진다. 총면적은 A 216 m², B 567 m²로 유지된다. B에서 17번 침실까지 가는 독립 경로는 13번 창고를 지나므로 거주자가 창고를 자유롭게 드나들 수 있어야 한다.
