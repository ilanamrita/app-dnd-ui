export interface Flowchart {
  id: string
  name: string
  campaignId: string | null
  campaignName: string | null
  thumbnail: string | null
  createdAt: number
  updatedAt: number
}

export interface FlowchartDetail {
  board: Flowchart
  scene: string
}
