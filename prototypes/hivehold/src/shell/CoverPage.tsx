import { useStory } from '@/story/engine'
import { DoodleBee } from './DoodleBee'

export function CoverPage() {
  const begin = useStory((s) => s.begin)
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center font-hand">
      <h1 className="text-[56px] leading-none text-ink">Hivehold</h1>
      <DoodleBee size={72} className="-rotate-6" />
      <p className="text-[26px] leading-[34px] text-graphite">You're Maya. Four bees, one hive.</p>
      <button
        type="button"
        onClick={begin}
        className="mt-4 rounded-full border-2 border-graphite px-6 py-1 text-[26px] text-ink transition-colors hover:bg-honey/40 focus-visible:outline-2 focus-visible:outline-amber"
      >
        open the notebook
      </button>
    </div>
  )
}
