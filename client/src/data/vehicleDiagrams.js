export const VEHICLE_TYPE_OPTIONS = [
  { id: 'car', label: 'Otomobil' },
  { id: 'motorcycle', label: 'Motosiklet' }
]

export const getVehicleTypeLabel = (type) => {
  const found = VEHICLE_TYPE_OPTIONS.find((entry) => entry.id === type)
  return found?.label || 'Otomobil'
}

/** @typedef {{ id: string, label: string, x: number, y: number, w: number, h: number, rx?: number }} DiagramZone */
/** @typedef {{ type: 'path'|'ellipse'|'rect', d?: string, x?: number, y?: number, w?: number, h?: number, cx?: number, cy?: number, rx?: number, ry?: number, fill?: string, stroke?: string, strokeWidth?: number, opacity?: number }} SilhouettePart */

/** @type {{ viewBox: string, silhouette: SilhouettePart[], zones: DiagramZone[] }} */
export const CAR_DIAGRAM = {
  viewBox: '0 0 760 440',
  silhouette: [
    {
      type: 'path',
      d: 'M 380 52 C 300 52 248 78 232 128 L 218 198 Q 212 228 218 258 L 232 318 C 248 368 300 392 380 394 C 460 392 512 368 528 318 L 542 258 Q 548 228 542 198 L 528 128 C 512 78 460 52 380 52 Z',
      fill: '#e8edf2',
      stroke: '#374151',
      strokeWidth: 3
    },
    {
      type: 'path',
      d: 'M 292 118 L 468 118 L 458 178 L 302 178 Z',
      fill: '#c7d2fe',
      stroke: '#64748b',
      strokeWidth: 1.5,
      opacity: 0.65
    },
    {
      type: 'path',
      d: 'M 302 268 L 458 268 L 468 318 L 292 318 Z',
      fill: '#dbeafe',
      stroke: '#64748b',
      strokeWidth: 1.5,
      opacity: 0.45
    },
    { type: 'ellipse', cx: 228, cy: 118, rx: 44, ry: 26, fill: '#4b5563', stroke: '#1f2937', strokeWidth: 2 },
    { type: 'ellipse', cx: 532, cy: 118, rx: 44, ry: 26, fill: '#4b5563', stroke: '#1f2937', strokeWidth: 2 },
    { type: 'ellipse', cx: 228, cy: 318, rx: 44, ry: 26, fill: '#4b5563', stroke: '#1f2937', strokeWidth: 2 },
    { type: 'ellipse', cx: 532, cy: 318, rx: 44, ry: 26, fill: '#4b5563', stroke: '#1f2937', strokeWidth: 2 },
    { type: 'ellipse', cx: 228, cy: 118, rx: 22, ry: 12, fill: '#9ca3af', stroke: 'none' },
    { type: 'ellipse', cx: 532, cy: 118, rx: 22, ry: 12, fill: '#9ca3af', stroke: 'none' },
    { type: 'ellipse', cx: 228, cy: 318, rx: 22, ry: 12, fill: '#9ca3af', stroke: 'none' },
    { type: 'ellipse', cx: 532, cy: 318, rx: 22, ry: 12, fill: '#9ca3af', stroke: 'none' },
    { type: 'path', d: 'M 380 52 L 380 394', stroke: '#94a3b8', strokeWidth: 1, opacity: 0.35 },
    { type: 'path', d: 'M 268 218 L 492 218', stroke: '#94a3b8', strokeWidth: 1, opacity: 0.35 }
  ],
  zones: [
    { id: 'front-bumper', label: 'Ön Tampon', x: 318, y: 58, w: 124, h: 28, rx: 8 },
    { id: 'hood', label: 'Kaput', x: 298, y: 92, w: 164, h: 48, rx: 10 },
    { id: 'windshield', label: 'Ön Cam', x: 304, y: 142, w: 152, h: 40, rx: 8 },
    { id: 'roof', label: 'Tavan', x: 296, y: 186, w: 168, h: 72, rx: 12 },
    { id: 'trunk', label: 'Bagaj', x: 300, y: 262, w: 160, h: 52, rx: 10 },
    { id: 'rear-bumper', label: 'Arka Tampon', x: 318, y: 322, w: 124, h: 28, rx: 8 },
    { id: 'front-left-wheel', label: 'Ön Sol Teker', x: 188, y: 96, w: 80, h: 48, rx: 10 },
    { id: 'front-right-wheel', label: 'Ön Sağ Teker', x: 492, y: 96, w: 80, h: 48, rx: 10 },
    { id: 'rear-left-wheel', label: 'Arka Sol Teker', x: 188, y: 296, w: 80, h: 48, rx: 10 },
    { id: 'rear-right-wheel', label: 'Arka Sağ Teker', x: 492, y: 296, w: 80, h: 48, rx: 10 },
    { id: 'left-side', label: 'Sol Yan', x: 262, y: 178, w: 36, h: 104, rx: 8 },
    { id: 'right-side', label: 'Sağ Yan', x: 462, y: 178, w: 36, h: 104, rx: 8 }
  ]
}

/** @type {{ viewBox: string, silhouette: SilhouettePart[], zones: DiagramZone[] }} */
export const MOTORCYCLE_DIAGRAM = {
  viewBox: '0 0 760 440',
  silhouette: [
    {
      type: 'path',
      d: 'M 300 88 L 460 88 L 448 108 L 438 130 L 448 175 L 452 220 L 448 280 L 438 330 L 448 355 L 460 375 L 380 382 L 300 375 L 312 355 L 322 330 L 312 280 L 308 220 L 312 175 L 322 130 L 312 108 Z',
      fill: '#e8edf2',
      stroke: '#374151',
      strokeWidth: 3
    },
    {
      type: 'path',
      d: 'M 338 128 L 422 128 L 428 210 L 332 210 Z',
      fill: '#fde68a',
      stroke: '#64748b',
      strokeWidth: 1.5,
      opacity: 0.55
    },
    {
      type: 'path',
      d: 'M 332 218 L 428 218 L 422 298 L 338 298 Z',
      fill: '#dbeafe',
      stroke: '#64748b',
      strokeWidth: 1.5,
      opacity: 0.45
    },
    { type: 'ellipse', cx: 380, cy: 108, rx: 52, ry: 22, fill: '#4b5563', stroke: '#1f2937', strokeWidth: 2 },
    { type: 'ellipse', cx: 380, cy: 358, rx: 52, ry: 22, fill: '#4b5563', stroke: '#1f2937', strokeWidth: 2 },
    { type: 'ellipse', cx: 380, cy: 108, rx: 26, ry: 10, fill: '#9ca3af', stroke: 'none' },
    { type: 'ellipse', cx: 380, cy: 358, rx: 26, ry: 10, fill: '#9ca3af', stroke: 'none' },
    { type: 'path', d: 'M 280 200 Q 300 240 280 280', stroke: '#6b7280', strokeWidth: 8, opacity: 0.35 },
    { type: 'path', d: 'M 480 200 Q 460 240 480 280', stroke: '#6b7280', strokeWidth: 8, opacity: 0.35 }
  ],
  zones: [
    { id: 'handlebar', label: 'Gidon / Ön', x: 308, y: 72, w: 144, h: 36, rx: 8 },
    { id: 'headlight', label: 'Far', x: 348, y: 108, w: 64, h: 32, rx: 8 },
    { id: 'fuel-tank', label: 'Depo', x: 334, y: 148, w: 92, h: 52, rx: 10 },
    { id: 'seat', label: 'Sele', x: 330, y: 206, w: 100, h: 58, rx: 10 },
    { id: 'front-wheel', label: 'Ön Teker', x: 322, y: 82, w: 116, h: 52, rx: 12 },
    { id: 'rear-wheel', label: 'Arka Teker', x: 322, y: 332, w: 116, h: 52, rx: 12 },
    { id: 'rear-fender', label: 'Arka Çamurluk', x: 328, y: 378, w: 104, h: 32, rx: 8 },
    { id: 'frame-left', label: 'Sol Şasi', x: 288, y: 138, w: 44, h: 120, rx: 8 },
    { id: 'frame-right', label: 'Sağ Şasi', x: 428, y: 138, w: 44, h: 120, rx: 8 },
    { id: 'exhaust-left', label: 'Sol Egzoz', x: 258, y: 198, w: 48, h: 88, rx: 8 },
    { id: 'exhaust-right', label: 'Sağ Egzoz', x: 454, y: 198, w: 48, h: 88, rx: 8 }
  ]
}

export const getVehicleDiagramConfig = (vehicleType) => {
  return vehicleType === 'motorcycle' ? MOTORCYCLE_DIAGRAM : CAR_DIAGRAM
}

export const filterMarksForVehicleType = (marks, vehicleType) => {
  const config = getVehicleDiagramConfig(vehicleType)
  const validIds = new Set(config.zones.map((zone) => zone.id))
  const next = {}
  Object.entries(marks || {}).forEach(([zoneId, value]) => {
    if (validIds.has(zoneId)) {
      next[zoneId] = value
    }
  })
  return next
}
