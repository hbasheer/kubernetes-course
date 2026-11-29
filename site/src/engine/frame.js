export function computeFrame(diagram, step) {
  const shown = step.show ? new Set(step.show) : null;
  const highlighted = new Set(step.highlight ?? []);
  return {
    nodes: diagram.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      kind: n.kind,
      x: n.x,
      y: n.y,
      visible: shown ? shown.has(n.id) : true,
      highlighted: highlighted.has(n.id),
    })),
    flow: step.flow ?? null,
  };
}
