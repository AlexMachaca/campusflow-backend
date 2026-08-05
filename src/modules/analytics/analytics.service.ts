import { Injectable } from '@nestjs/common';
import { NodesService } from '../nodes/nodes.service';
import { ReadingsService } from '../readings/readings.service';

export interface PeakHourResult {
  zone: string;
  hour: number;
  avgOccupancyRate: number;
  samples: number;
}

interface MapEntry {
  key: string;
  zone: string;
  hour: number;
  occupied: 0 | 1;
}

interface ReducedGroup {
  zone: string;
  hour: number;
  occupiedCount: number;
  total: number;
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly nodesService: NodesService,
    private readonly readingsService: ReadingsService,
  ) {}

  // MapReduce manual: reduce el histórico completo de lecturas a la tasa de
  // ocupación promedio por (zona, hora del día), para detectar horas pico.
  async getPeakHours(): Promise<PeakHourResult[]> {
    const [readings, nodes] = await Promise.all([
      this.readingsService.findAll(),
      this.nodesService.findAll(),
    ]);
    const zoneByNodeId = new Map(nodes.map((node) => [node.nodeId, node.zone]));

    // --- Map: cada lectura -> { zona, hora, ocupado } ---
    const mapped: MapEntry[] = readings.map((reading) => {
      const zone = zoneByNodeId.get(reading.nodeId) ?? 'zona-desconocida';
      const hour = reading.ts.getHours();
      return { key: `${zone}::${hour}`, zone, hour, occupied: reading.occupied ? 1 : 0 };
    });

    // --- Reduce: agrupa por (zona, hora) sumando ocupadas y total de muestras ---
    const grouped = new Map<string, ReducedGroup>();
    for (const entry of mapped) {
      const existing = grouped.get(entry.key);
      if (existing) {
        existing.occupiedCount += entry.occupied;
        existing.total += 1;
      } else {
        grouped.set(entry.key, {
          zone: entry.zone,
          hour: entry.hour,
          occupiedCount: entry.occupied,
          total: 1,
        });
      }
    }

    return Array.from(grouped.values())
      .map((group) => ({
        zone: group.zone,
        hour: group.hour,
        avgOccupancyRate: group.occupiedCount / group.total,
        samples: group.total,
      }))
      .sort((a, b) => b.avgOccupancyRate - a.avgOccupancyRate);
  }
}
