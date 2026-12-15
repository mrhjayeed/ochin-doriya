export function getColLabel(colIndex: number): string {
  return String.fromCharCode(65 + colIndex);
}

export function getRowLabel(rowIndex: number): string {
  return (rowIndex + 1).toString();
}

export function getCoordinateLabel(row: number, col: number): string {
  return `${getColLabel(col)}${getRowLabel(row)}`;
}
