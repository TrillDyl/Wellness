import { dayTypeInfo, exercisesFor, repRangeText, type DayType } from '../domain/program'
import { DataCard } from './DataCard'

const trainingDays: DayType[] = ['push', 'pull', 'legs']

/** Reached from the gear on Home. The program editor arrives in phase 3; data tools are here now. */
export function ProgramScreen({ onBack }: { onBack: () => void }) {
  return (
    <section class="screen">
      <button type="button" class="back" onClick={onBack}>
        ‹ Home
      </button>
      <h1>Program</h1>
      {trainingDays.map((day) => (
        <div class="card" key={day}>
          <h2 class="card-title" style={{ color: dayTypeInfo[day].color }}>
            {dayTypeInfo[day].name}
          </h2>
          {exercisesFor(day).map((e) => (
            <div class="row" key={e.id}>
              <span>{e.name}</span>
              <span class="number muted">{repRangeText(e)}</span>
            </div>
          ))}
        </div>
      ))}
      <DataCard />
    </section>
  )
}
