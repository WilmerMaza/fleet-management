/**
 * Construcción del grafo de dependencias y detección de ciclos.
 */

/**
 * @param {object[]} relations
 * @param {string[]} fileNodes
 */
export function buildGraph(relations, fileNodes, { schemaVersion }) {
  const nodeSet = new Set(fileNodes);
  for (const r of relations) {
    if (typeof r.from === 'string' && r.from.includes('/')) nodeSet.add(r.from);
    if (typeof r.to === 'string' && r.to.includes('/') && !r.to.includes('#')) nodeSet.add(r.to);
  }

  const nodes = [...nodeSet].sort().map((id) => ({
    id,
    kind: id.endsWith('.ts')
      ? 'typescript'
      : id.endsWith('.html')
        ? 'template'
        : id.endsWith('.scss') || id.endsWith('.css')
          ? 'style'
          : 'node',
  }));

  const edges = [];
  for (const r of relations) {
    if (typeof r.to !== 'string') continue;
    if (r.to.includes('#')) continue;
    // inject(Token) textual no es arista de archivo salvo que `to` sea un path conocido
    if (r.type === 'injects' && !nodeSet.has(r.to) && !r.to.includes('/')) continue;
    // Solo aristas hacia nodos de archivo (path o id presente en fileNodes)
    if (!nodeSet.has(r.to) && !r.to.includes('/')) continue;
    edges.push({
      id: `${r.type}:${r.from}->${r.to}`,
      type: r.type,
      from: r.from,
      to: r.to,
      confidence: r.confidence ?? 'medium',
      evidence: r.evidence ?? null,
    });
  }

  // Dedup edges
  const seen = new Set();
  const uniqueEdges = [];
  for (const e of edges) {
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    uniqueEdges.push(e);
  }

  return {
    schemaVersion,
    nodes,
    edges: uniqueEdges,
  };
}

/**
 * Detecta ciclos en el subgrafo `imports` (archivos).
 * @returns {string[][]} ciclos (lista de paths)
 */
export function findImportCycles(graph) {
  const adj = new Map();
  for (const n of graph.nodes) adj.set(n.id, []);
  for (const e of graph.edges) {
    if (e.type !== 'imports') continue;
    if (!adj.has(e.from)) adj.set(e.from, []);
    adj.get(e.from).push(e.to);
  }

  const cycles = [];
  const visiting = new Set();
  const visited = new Set();
  const stack = [];

  function dfs(node) {
    if (visiting.has(node)) {
      const idx = stack.indexOf(node);
      if (idx >= 0) cycles.push([...stack.slice(idx), node]);
      return;
    }
    if (visited.has(node)) return;
    visiting.add(node);
    stack.push(node);
    for (const next of adj.get(node) ?? []) {
      dfs(next);
    }
    stack.pop();
    visiting.delete(node);
    visited.add(node);
  }

  for (const n of adj.keys()) dfs(n);

  // Dedup ciclos rotados
  const uniq = [];
  const keys = new Set();
  for (const c of cycles) {
    const body = c.slice(0, -1);
    const min = Math.min(...body.map((_, i) => i));
    // normalize by rotating to lexicographically smallest node
    let best = body.join('>');
    for (let i = 0; i < body.length; i++) {
      const rot = [...body.slice(i), ...body.slice(0, i)].join('>');
      if (rot < best) best = rot;
    }
    if (!keys.has(best)) {
      keys.add(best);
      uniq.push(c);
    }
  }
  return uniq;
}

/**
 * Dependencias entrantes/salientes de un archivo.
 */
export function neighbors(graph, filePath) {
  const outgoing = graph.edges.filter((e) => e.from === filePath);
  const incoming = graph.edges.filter((e) => e.to === filePath);
  return { outgoing, incoming };
}
