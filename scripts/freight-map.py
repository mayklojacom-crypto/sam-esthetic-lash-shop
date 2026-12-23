"""Generate CEP road distances locally from IBGE CNEFE 2022 and OSM. See README."""
import csv
import heapq
import io
import json
import math
import statistics
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

import osmium

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = '74963580'
MUNICIPALITIES = ['5201405', '5208707']
SPEED = dict(motorway=75, trunk=65, primary=50, secondary=42, tertiary=36,
             unclassified=30, residential=26, living_street=12, service=12)


def point(lon, lat):
    # Local metric grid centred on the two municipalities.
    return round((lon + 49.25) * 106610, 1), round((lat + 16.7) * 110670, 1)


def postal_centres():
    centres = {}
    for city in MUNICIPALITIES:
        groups = defaultdict(set)
        with zipfile.ZipFile(city + '.zip') as z:
            f = io.TextIOWrapper(z.open(z.namelist()[0]), encoding='utf-8-sig')
            rows = csv.reader(f, delimiter=';')
            cols = next(rows)
            cp, la, lo = [cols.index(c) for c in ('CEP', 'LATITUDE', 'LONGITUDE')]
            for r in rows:
                cep = r[cp]
                if len(cep) == 8 and cep.isdigit() and r[la] and r[lo]:
                    groups[cep].add(point(float(r[lo]), float(r[la])))
        for cep, points in sorted(groups.items()):
            # Deduplicate multi-unit buildings. Snap the median to a surveyed point.
            centre = tuple(map(statistics.median, zip(*points)))
            if sum(math.dist(p, centre) < 1200 for p in points) < 0.6 * len(points):
                continue
            near = min(points, key=lambda p: (math.dist(p, centre), p))
            if math.dist(near, centre) < 350:
                centres[cep] = (city, near)
        print(city, len(groups), 'CEPs', flush=True)
    return centres


def streets():
    # Stream a regional .pbf once. Retain only road segments around both cities.
    ways, turns = [], []
    fp = osmium.FileProcessor('co.pbf').with_locations('flex_mem')
    fp = fp.with_filter(osmium.filter.EntityFilter(osmium.osm.WAY | osmium.osm.RELATION))
    fp = fp.with_filter(osmium.filter.KeyFilter('highway', 'restriction'))
    for obj in fp:
        tags = obj.tags
        if obj.is_relation():
            kind = tags.get('restriction', '')
            if kind.startswith(('no_', 'only_')) and 'motorcar' not in tags.get('except', ''):
                members = {m.role: m.ref for m in obj.members if m.role != 'via' or m.type == 'n'}
                if all(k in members for k in ('from', 'via', 'to')):
                    turns.append((members['via'], members['from'], members['to'], kind))
            continue
        road = tags.get('highway', '')
        base = road.removesuffix('_link')
        if base not in SPEED or len(obj.nodes) < 2:
            continue
        start = obj.nodes[0].location
        if not start.valid() or not (-49.62 < start.lon < -48.88 and -17.04 < start.lat < -16.30):
            continue
        access = next((tags[k] for k in ('motorcar', 'motor_vehicle', 'vehicle', 'access') if k in tags), 'yes')
        if access not in ('permissive', 'yes', 'designated') or tags.get('service') in ('parking_aisle', 'driveway', 'drive-through'):
            continue
        speed = min(SPEED[base], 30) if road.endswith('_link') else SPEED[base]
        if tags.get('surface') in ('gravel', 'dirt', 'unpaved', 'sand', 'ground'):
            speed = min(speed, 15)
        if tags.get('maxspeed', '').isdigit():
            speed = min(speed, max(5, int(tags['maxspeed'])))
        direction = tags.get('oneway', 'yes' if tags.get('junction') == 'roundabout' or base == 'motorway' else 'no')
        nodes = [(n.ref, point(n.lon, n.lat)) for n in obj.nodes if n.location.valid()]
        if len(nodes) != len(obj.nodes):
            continue
        if direction == '-1':
            nodes.reverse()
            direction = 'yes'
        ways.append((obj.id, nodes, speed, direction in ('yes', '1', 'true'),
                     base not in ('motorway', 'trunk') and road == base))
    return ways, turns


def distances(centres, ways, turns):
    # Split each street at the closest point to each CEP. Do not allow a
    # destination to snap to a motorway, an exit ramp or a distant road.
    grid, cuts = defaultdict(list), defaultdict(list)
    for wid, nodes, speed, one, local in ways:
        if not local:
            continue
        for (a, (x, y)), (b, (xx, yy)) in zip(nodes, nodes[1:]):
            dx, dy = xx-x, yy-y
            d2 = dx*dx + dy*dy
            if d2 == 0:
                continue
            for i in range(math.floor(min(x, xx)/180), math.floor(max(x, xx)/180)+1):
                for j in range(math.floor(min(y, yy)/180), math.floor(max(y, yy)/180)+1):
                    grid[i, j].append((a, b, x, y, dx, dy, d2, wid))
    for cep, (city, (px, py)) in centres.items():
        gx, gy = math.floor(px/180), math.floor(py/180)
        best = (180,)
        for i in range(gx-1, gx+2):
            for j in range(gy-1, gy+2):
                for a, b, x, y, dx, dy, d2, wid in grid.get((i, j), ()):
                    t = min(1, max(0, ((px-x)*dx+(py-y)*dy)/d2))
                    best = min(best, (math.hypot(px-x-t*dx, py-y-t*dy), wid, a, b, t))
        if len(best) > 1:
            _, wid, a, b, t = best
            cuts[wid, a, b].append((t, -int(cep)))
    del grid
    edges = defaultdict(list)
    for wid, nodes, speed, one, local in ways:
        for (a, p), (b, q) in zip(nodes, nodes[1:]):
            length = math.dist(p, q)
            stops = [(0, a), *sorted(cuts.get((wid, a, b), [])), (1, b)]
            for (s, u), (t, v) in zip(stops, stops[1:]):
                metres = (t-s)*length
                edges[u].append((v, wid, metres, metres*3.6/speed))
                if not one:
                    edges[v].append((u, wid, metres, metres*3.6/speed))
    restriction = defaultdict(list)
    for via, f, to, kind in turns:
        restriction[via, f].append((to, kind))
    # One-to-all Dijkstra. Cost in seconds chooses the route, while the
    # published distance is its length in metres, with no turn penalty added.
    queue, visited, result = [(0, 0, -int(ORIGIN), 0, 0)], set(), {}
    while queue:
        elapsed, metres, node, prevway, prev = heapq.heappop(queue)
        state = (node, prevway, prev) if (node, prevway) in restriction else (node,)
        if state in visited:
            continue
        visited.add(state)
        if node < 0:
            result.setdefault(str(-node), round(metres))
        for nxt, wid, length, seconds in edges.get(node, ()):
            if nxt == prev:
                continue
            if any((nxt == prev if kind == 'no_u_turn' and to == prevway else
                    (wid != to if kind.startswith('only_') else wid == to))
                   for to, kind in restriction.get((node, prevway), ())):
                continue
            penalty = 3 if prevway and wid != prevway else 0
            heapq.heappush(queue, (elapsed+seconds+penalty, metres+length, nxt, wid, node))
    assert result.get(ORIGIN) == 0 and len(result) > 15000
    output = {}
    for cep, metres in sorted(result.items()):
        direct = math.dist(centres[ORIGIN][1], centres[cep][1])
        if metres <= min(100000, direct*2.5 + 3000) and metres >= direct-365:
            output[cep] = [centres[cep][0], metres]
    return output


if __name__ == '__main__':
    if '--prepare' in sys.argv:
        Path('centres.json').write_text(json.dumps(postal_centres()))
        ways, turns = streets()
        print(len(ways), 'roads', len(turns), 'regional restrictions')
        Path('roads.json').write_text(json.dumps([ways, turns]))
    if '--build' in sys.argv:
        centres = json.loads(Path('centres.json').read_text())
        table = distances(centres, *json.loads(Path('roads.json').read_text()))
        print('Coverage', len(table), 'of', len(centres), 'reliable centres')
        for city in MUNICIPALITIES:
            print(city, sum(c == city for c, m in table.values()))
        target = ROOT / 'supabase/functions/local-route-freight/cep.json'
        target.write_text(json.dumps(table, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
