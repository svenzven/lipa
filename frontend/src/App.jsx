import './App.css'

export default function App() {
  return (
    <div className="max-w-[390px] mx-auto p-5 flex flex-col gap-3.5">
      <h1 className="font-display text-[26px] font-bold">Bok, Mia</h1>

      <div className="bg-primary text-on-primary rounded-[20px] p-[18px]">
        <p className="text-[15px]">Do kraja mjeseca ostat će ti</p>
        <p className="font-display text-[38px] font-bold">60 – 120 €</p>
      </div>

      <button className="bg-primary text-on-primary font-semibold rounded-2xl py-[15px]">
        Spremi trošak
      </button>
    </div>
  )
}