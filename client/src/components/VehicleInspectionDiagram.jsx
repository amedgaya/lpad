import { getVehicleDiagramConfig, getVehicleTypeLabel } from '../data/vehicleDiagrams'

const MARK_META = {
  damage: { label: 'Hasar', color: '#dc2626' },
  illegal_mod: { label: 'Illegal Modifiye', color: '#f59e0b' },
  inspect: { label: 'İnceleme', color: '#3b82f6' }
}

const renderSilhouettePart = (part, index) => {
  const key = `silhouette-${index}`
  const common = {
    fill: part.fill || '#e5e7eb',
    stroke: part.stroke || 'none',
    strokeWidth: part.strokeWidth || 0,
    opacity: part.opacity ?? 1
  }

  if (part.type === 'ellipse') {
    return (
      <ellipse
        key={key}
        cx={part.cx}
        cy={part.cy}
        rx={part.rx}
        ry={part.ry}
        {...common}
      />
    )
  }

  if (part.type === 'rect') {
    return (
      <rect
        key={key}
        x={part.x}
        y={part.y}
        width={part.w}
        height={part.h}
        rx={part.rx || 0}
        {...common}
      />
    )
  }

  return (
    <path
      key={key}
      d={part.d}
      {...common}
    />
  )
}

function VehicleInspectionDiagram({ vehicleType = 'car', marks = {}, onPaint, readOnly = false }) {
  const config = getVehicleDiagramConfig(vehicleType)

  const handleZonePaint = (zoneId) => {
    if (readOnly || !onPaint) return
    onPaint(zoneId, 'paint')
  }

  const handleZoneErase = (zoneId, event) => {
    if (readOnly || !onPaint) return
    event.preventDefault()
    onPaint(zoneId, 'erase')
  }

  return (
    <div className="space-y-2">
      <p className="text-[10px] text-gray-500 text-center font-medium">
        Üstten görünüm — {getVehicleTypeLabel(vehicleType)}
      </p>
      <svg
        viewBox={config.viewBox}
        className="w-full rounded border border-gray-300 bg-gradient-to-b from-slate-100 to-slate-200"
        onContextMenu={(event) => event.preventDefault()}
      >
        <g pointerEvents="none">
          {config.silhouette.map((part, index) => renderSilhouettePart(part, index))}
        </g>

        {config.zones.map((zone) => {
          const type = marks?.[zone.id]
          const fillColor = type ? MARK_META[type]?.color : '#94a3b8'

          return (
            <g key={zone.id}>
              <rect
                x={zone.x}
                y={zone.y}
                width={zone.w}
                height={zone.h}
                rx={zone.rx || 10}
                fill={fillColor}
                fillOpacity={type ? 0.82 : 0.14}
                stroke={type ? fillColor : '#64748b'}
                strokeWidth={type ? 2 : 1}
                strokeDasharray={type ? 'none' : '5 4'}
                pointerEvents={readOnly ? 'none' : 'all'}
                style={{ cursor: readOnly ? 'default' : 'crosshair' }}
                onClick={() => handleZonePaint(zone.id)}
                onContextMenu={(event) => handleZoneErase(zone.id, event)}
              />
              <text
                x={zone.x + zone.w / 2}
                y={zone.y + zone.h / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#111827"
                fontSize={zone.w < 70 ? 8 : 10}
                fontWeight={type ? 600 : 500}
                pointerEvents="none"
              >
                {zone.label}
              </text>
            </g>
          )
        })}
      </svg>

      <div className="grid grid-cols-3 gap-2 text-[10px]">
        {Object.entries(MARK_META).map(([key, meta]) => (
          <div key={key} className="flex items-center gap-2 border border-gray-300 rounded px-2 py-1 bg-white">
            <span className="inline-block w-4 h-3 rounded" style={{ backgroundColor: meta.color }} />
            <span>{meta.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default VehicleInspectionDiagram
export { MARK_META }
