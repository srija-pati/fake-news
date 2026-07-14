export function labelBadge(label: string): string {
  switch (label) {
    case "Likely Real":
      return "bg-success text-success-foreground hover:bg-success/90";
    case "Likely Fake":
      return "bg-destructive text-destructive-foreground hover:bg-destructive/90";
    case "Misleading":
    case "Partially True":
      return "bg-warning text-warning-foreground hover:bg-warning/90";
    case "Satire":
      return "bg-satire text-satire-foreground hover:bg-satire/90";
    default:
      return "bg-muted text-muted-foreground hover:bg-muted/80";
  }
}

export function scoreColor(score: number): string {
  if (score >= 70) return "bg-success";
  if (score >= 40) return "bg-warning";
  return "bg-destructive";
}
