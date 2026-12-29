import { NavigationEdge, NavigationNode, RouteResult } from '../types/campus';

export interface RouteOptions {
  accessibleOnly?: boolean;
  avoidStairs?: boolean;
  preferElevators?: boolean;
}

/**
 * Computes the shortest or most accessible indoor path between two nodes
 * using Dijkstra's algorithm over the configured campus graph.
 * Distances come strictly from configured edges — never fabricated.
 */
export function computeIndoorRoute(
  nodes: NavigationNode[],
  edges: NavigationEdge[],
  startNodeId: string,
  endNodeId: string,
  options: RouteOptions = {}
): RouteResult | null {
  const nodeMap = new Map<string, NavigationNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  if (!nodeMap.has(startNodeId) || !nodeMap.has(endNodeId)) {
    return null;
  }

  if (startNodeId === endNodeId) {
    const node = nodeMap.get(startNodeId)!;
    return {
      nodeIds: [startNodeId],
      nodes: [node],
      totalDistanceMeters: 0,
      estimatedMinutes: 0,
      usedElevator: false,
      steps: [`You are already at ${node.label}.`],
    };
  }

  const adj = new Map<string, Array<{ to: string; weight: number; edge: NavigationEdge }>>();
  for (const n of nodes) {
    adj.set(n.id, []);
  }

  const forbidStairs = Boolean(options.accessibleOnly || options.avoidStairs);

  for (const edge of edges) {
    if (forbidStairs && (edge.type === 'stairs' || !edge.accessible)) {
      continue;
    }

    // Preference weights keep real distance separate from routing penalty
    let weight = edge.distanceMeters;
    if (options.preferElevators && edge.type === 'stairs') {
      weight += 60;
    }
    if (options.preferElevators && edge.type === 'elevator') {
      weight = Math.max(1, edge.distanceMeters - 4);
    }

    adj.get(edge.from)?.push({ to: edge.to, weight, edge });
    adj.get(edge.to)?.push({ to: edge.from, weight, edge });
  }

  const dist = new Map<string, number>();
  const realDist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: NavigationEdge } | null>();
  const unvisited = new Set<string>(nodes.map((n) => n.id));

  for (const n of nodes) {
    dist.set(n.id, Infinity);
    realDist.set(n.id, Infinity);
    prev.set(n.id, null);
  }
  dist.set(startNodeId, 0);
  realDist.set(startNodeId, 0);

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        current = id;
      }
    }

    if (current === null || best === Infinity) break;
    if (current === endNodeId) break;

    unvisited.delete(current);

    for (const neighbor of adj.get(current) ?? []) {
      if (!unvisited.has(neighbor.to)) continue;
      const alt = best + neighbor.weight;
      if (alt < (dist.get(neighbor.to) ?? Infinity)) {
        dist.set(neighbor.to, alt);
        realDist.set(neighbor.to, (realDist.get(current) ?? 0) + neighbor.edge.distanceMeters);
        prev.set(neighbor.to, { nodeId: current, edge: neighbor.edge });
      }
    }
  }

  if ((dist.get(endNodeId) ?? Infinity) === Infinity) {
    return null;
  }

  const pathIds: string[] = [];
  const pathEdges: NavigationEdge[] = [];
  let cursor: string | null = endNodeId;
  while (cursor) {
    pathIds.unshift(cursor);
    const step = prev.get(cursor);
    if (step) {
      pathEdges.unshift(step.edge);
      cursor = step.nodeId;
    } else {
      cursor = null;
    }
  }

  const pathNodes = pathIds.map((id) => nodeMap.get(id)!);
  const totalDistanceMeters = Math.round((realDist.get(endNodeId) ?? 0) * 10) / 10;
  // Average indoor walking speed ~1.25 m/s (75 m/min)
  const estimatedMinutes = Math.max(1, Math.ceil(totalDistanceMeters / 75));
  const usedElevator = pathEdges.some((e) => e.type === 'elevator');

  const steps: string[] = [`Start at ${pathNodes[0].label} (Floor ${pathNodes[0].floor}).`];
  for (let i = 0; i < pathEdges.length; i++) {
    const edge = pathEdges[i];
    const from = pathNodes[i];
    const to = pathNodes[i + 1];
    if (edge.type === 'elevator') {
      steps.push(`Take elevator from Floor ${from.floor} to Floor ${to.floor} (${edge.distanceMeters} m).`);
    } else if (edge.type === 'stairs') {
      steps.push(`Take stairs from Floor ${from.floor} to Floor ${to.floor} (${edge.distanceMeters} m).`);
    } else {
      steps.push(`Walk along corridor to ${to.label} (${edge.distanceMeters} m).`);
    }
  }
  steps.push(`Arrive at ${pathNodes[pathNodes.length - 1].label}.`);

  return {
    nodeIds: pathIds,
    nodes: pathNodes,
    totalDistanceMeters,
    estimatedMinutes,
    usedElevator,
    steps,
  };
}
