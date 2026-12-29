// Playtest values in USD and scheduled block minutes, not real operating data.
export const cities = {
  EOH: { name: 'Medellín', airport: 'Olaya Herrera', minutes: 40, fare: 90, fee: 73, demand: [22, 19] },
  BOG: { name: 'Bogotá', airport: 'El Dorado', minutes: 55, fare: 115, fee: 135, demand: [30, 27] },
  CLO: { name: 'Cali', airport: 'Alfonso Bonilla Aragón', minutes: 35, fare: 75, fee: 51, demand: [14, 12] },
  CTG: { name: 'Cartagena', airport: 'Rafael Núñez', minutes: 105, fare: 175, fee: 118, demand: [18, 21] },
  BGA: { name: 'Bucaramanga', airport: 'Palonegro', minutes: 70, fare: 125, fee: 78, demand: [13, 10] },
  PSO: { name: 'Pasto', airport: 'Antonio Nariño', minutes: 55, fare: 105, fee: 62, demand: [9, 12] },
}
export type Code = keyof typeof cities
export const codes = Object.keys(cities) as Code[]

export const airframes = {
  'HK-001': { model: 'Caravan', seats: 9, time: 1, fuel: 4, service: 7, lease: 0, color: '#ffd25b' },
  'HK-002': { model: 'Colibrí 6', seats: 6, time: 0.88, fuel: 3, service: 6, lease: 380, color: '#ff8472' },
  'HK-003': { model: 'Andino 18', seats: 18, time: 1.1, fuel: 8, service: 9, lease: 1150, color: '#95e9ff' },
}
export type Tail = keyof typeof airframes
export const tails = Object.keys(airframes) as Tail[]
export const fares = {
  saver: { label: 'Saver', factor: 0.8, demand: 1.35 },
  standard: { label: 'Standard', factor: 1, demand: 1 },
  flex: { label: 'Flex', factor: 1.25, demand: 0.57 },
}
export type Fare = keyof typeof fares
export const fareTypes = Object.keys(fares) as Fare[]
export const dailyCosts = { payroll: 180, hangar: 75, interest: 40 }
export const overhead = dailyCosts.payroll + dailyCosts.hangar + dailyCosts.interest
export const startingCash = 15000
export const debt = 350000
export const home = 'AXM'
export const money = (value: number) => (value < 0 ? '−' : '') + '$' + Math.abs(value).toLocaleString('en-US')
export const signed = (value: number) => (value > 0 ? '+' : '') + money(value)

// One local shipper each day. Deadline is minutes after the airport opens.
// A crate uses the weight allowance of one outbound seat.
export const shippers = {
  coffee: { name: 'Café Los Andes', item: 'coffee samples', destination: 'EOH', crates: 3, deadline: 315, payment: 480 },
  roses: { name: 'Flores del Quindío', item: 'wedding roses', destination: 'BOG', crates: 4, deadline: 405, payment: 710 },
  film: { name: 'Cine Paraíso', item: 'camera gear', destination: 'CTG', crates: 2, deadline: 450, payment: 630 },
  fruit: { name: 'Mango Express', item: 'fresh mangoes', destination: 'CLO', crates: 3, deadline: 295, payment: 425 },
  jerseys: { name: 'Deportivo Armenia', item: 'team jerseys', destination: 'BGA', crates: 2, deadline: 400, payment: 490 },
  vinyl: { name: 'Discos Voladores', item: 'vinyl records', destination: 'PSO', crates: 3, deadline: 395, payment: 530 },
} as const
export type Contract = keyof typeof shippers
const contracts = Object.keys(shippers) as Contract[]
export const dailyContract = (day: number) => contracts[(day - 1) % contracts.length]
