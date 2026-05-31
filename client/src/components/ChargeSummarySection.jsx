import { useMemo } from 'react'
import {
  calculateChargeSummary,
  formatJailRange,
  formatMoneyRange,
  formatSeverity
} from '../utils/chargeSummary'

function ChargeSummarySection({ charges = [], penalCodes = [] }) {
  const { rows, summary } = useMemo(
    () => calculateChargeSummary(charges, penalCodes),
    [charges, penalCodes]
  )

  return (
    <>
      <div className="grid grid-cols-12 border-b border-gray-300 text-[10px] font-semibold bg-gray-100">
        <div className="col-span-1 p-1 border-r border-gray-300">SIRA</div>
        <div className="col-span-4 p-1 border-r border-gray-300">SUÇ MADDESİ</div>
        <div className="col-span-2 p-1 border-r border-gray-300">KOD</div>
        <div className="col-span-2 p-1 border-r border-gray-300">TEHLİKE</div>
        <div className="col-span-3 p-1">CEZA</div>
      </div>
      {rows.length > 0 ? (
        rows.map((row, index) => (
          <div key={`${row.code}-${index}`} className="grid grid-cols-12 border-b border-gray-300 text-[10px]">
            <div className="col-span-1 p-1 border-r border-gray-300">{index + 1}</div>
            <div className="col-span-4 p-1 border-r border-gray-300">{row.title || '-'}</div>
            <div className="col-span-2 p-1 border-r border-gray-300">{row.code || `A-${index + 1}`}</div>
            <div className="col-span-2 p-1 border-r border-gray-300 text-red-700 font-semibold">
              {formatSeverity(row.severity)}
            </div>
            <div className="col-span-3 p-1">
              <div>{formatMoneyRange(row.fine_min, row.fine_max)}</div>
              <div className="text-gray-600">{formatJailRange(row.jail_months_min, row.jail_months_max)}</div>
            </div>
          </div>
        ))
      ) : (
        <div className="p-2 border-b border-gray-300 text-[10px]">-</div>
      )}
      <div className="p-2 text-[10px] space-y-1 border-b border-gray-300 bg-gray-50">
        <div className="flex justify-between gap-2">
          <span className="font-semibold">TOPLAM TEHLİKE DERECESİ:</span>
          <span className="text-red-700 font-bold">{formatSeverity(summary.severityMax)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="font-semibold">TAHMİNİ PARA CEZASI:</span>
          <span className="text-slate-800 font-bold">{formatMoneyRange(summary.fineMin, summary.fineMax)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="font-semibold">TAHMİNİ HAPİS:</span>
          <span className="text-slate-800 font-bold">{formatJailRange(summary.jailMin, summary.jailMax)}</span>
        </div>
      </div>
    </>
  )
}

export default ChargeSummarySection
