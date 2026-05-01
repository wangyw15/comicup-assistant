import { useState, useEffect, useMemo } from 'react';
import type { Booth, BoothData, BoothGroup, DisplayBooth } from '@/types/booth';

type Phase = 'A' | 'B';

/** Determine if a hall is truly split into A/B (independent halls) */
function isSplitHall(hall: string): boolean {
  return hall === '6A馆' || hall === '6B馆' || hall === '7A馆' || hall === '7B馆';
}

/** Get grouping key for a booth */
function getGroupKey(booth: Booth): string {
  if (isSplitHall(booth.hall)) {
    // 6A/6B/7A/7B are independent halls - group by hall only
    return booth.hall;
  }
  // Other halls (2馆,3馆,4馆,5馆) - group by hall only, ignore internal A/B/C zones
  return booth.hall;
}

/** Get group label */
function getGroupLabel(key: string): string {
  return key;
}

function useBoothData() {
  const [data, setData] = useState<BoothData | null>(null);
  const [phase, setPhase] = useState<Phase>('A');
  const [filter, setFilter] = useState('');
  const [selectedHall, setSelectedHall] = useState<string>('全部');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/booth_data.json')
      .then((r) => r.json())
      .then((d: BoothData) => {
        setData(d);
        setLoading(false);
      });
  }, []);

  const currentBooths = useMemo(() => {
    if (!data) return [];
    return phase === 'A' ? data.phaseA : data.phaseB;
  }, [data, phase]);

  const halls = useMemo(() => {
    if (!data) return ['全部'];
    return ['全部', ...data.halls];
  }, [data]);

  const groupedBooths = useMemo((): BoothGroup[] => {
    if (!currentBooths.length) return [];

    // Filter by hall first
    let booths = currentBooths;
    if (selectedHall !== '全部') {
      booths = booths.filter((b) => b.hall === selectedHall);
    }

    // Group by computed key
    const groupMap = new Map<string, { label: string; items: Booth[] }>();

    booths.forEach((booth) => {
      const key = getGroupKey(booth);
      const label = getGroupLabel(key);
      if (!groupMap.has(key)) {
        groupMap.set(key, { label, items: [] });
      }
      groupMap.get(key)!.items.push(booth);
    });

    // Sort each group by number and check continuity
    const result: BoothGroup[] = [];
    const sortedKeys = Array.from(groupMap.keys()).sort((a, b) => a.localeCompare(b, 'zh-CN'));

    sortedKeys.forEach((key) => {
      const group = groupMap.get(key)!;
      const sorted = group.items.sort((a, b) => {
        // First sort by letter (prefix+letter), then by number
        const letterA = `${a.prefix}${a.letter}`;
        const letterB = `${b.prefix}${b.letter}`;
        if (letterA !== letterB) return letterA.localeCompare(letterB);
        return a.number - b.number;
      });

      // Check continuity and fill gaps, always start from 01 for each letter group
      const displayList: DisplayBooth[] = [];
      for (let i = 0; i < sorted.length; i++) {
        const current = sorted[i];
        const prev = i > 0 ? sorted[i - 1] : null;
        const currentLetter = `${current.prefix}${current.letter}`;
        const prevLetter = prev ? `${prev.prefix}${prev.letter}` : null;

        // When starting a new letter group, fill from 01 to current.number - 1
        if (!prev || currentLetter !== prevLetter) {
          if (current.number > 1) {
            for (let missing = 1; missing < current.number; missing++) {
              const missingId = `${current.prefix}${current.letter}${String(missing).padStart(2, '0')}`;
              displayList.push({
                id: missingId,
                name: '(空位)',
                ip: '',
                club: '',
                isMissing: true,
                isFiltered: false,
              });
            }
          }
        } else if (prev && current.number - prev.number > 1) {
          // Fill gap within same letter group
          for (let missing = prev.number + 1; missing < current.number; missing++) {
            const missingId = `${current.prefix}${current.letter}${String(missing).padStart(2, '0')}`;
            displayList.push({
              id: missingId,
              name: '(空位)',
              ip: '',
              club: '',
              isMissing: true,
              isFiltered: false,
            });
          }
        }

        // Check if this booth matches the filter (name, id, or ip)
        const matchesFilter =
          !filter ||
          current.name.toLowerCase().includes(filter.toLowerCase()) ||
          current.id.toLowerCase().includes(filter.toLowerCase()) ||
          current.ip.toLowerCase().includes(filter.toLowerCase());

        displayList.push({
          id: current.id,
          name: current.name,
          ip: current.ip,
          club: current.club,
          isMissing: false,
          isFiltered: matchesFilter,
        });
      }

      result.push({
        key,
        label: group.label,
        booths: displayList,
      });
    });

    return result;
  }, [currentBooths, selectedHall, filter]);

  // Stats
  const stats = useMemo(() => {
    if (!currentBooths.length) return { total: 0, filtered: 0, missing: 0 };
    const total = currentBooths.length;
    const filtered = filter
      ? currentBooths.filter(
          (b) =>
            b.name.toLowerCase().includes(filter.toLowerCase()) ||
            b.id.toLowerCase().includes(filter.toLowerCase()) ||
            b.ip.toLowerCase().includes(filter.toLowerCase())
        ).length
      : total;
    return {
      total,
      filtered,
      missing: groupedBooths.reduce((sum, g) => sum + g.booths.filter((b) => b.isMissing).length, 0),
    };
  }, [currentBooths, filter, groupedBooths]);

  const hallBboxes = useMemo(() => {
    if (!data) return {};
    return data.hallBboxes;
  }, [data]);

  const mapSize = useMemo(() => {
    if (!data) return { width: 4950, height: 6800 };
    return data.mapSize;
  }, [data]);

  return {
    phase,
    setPhase,
    filter,
    setFilter,
    selectedHall,
    setSelectedHall,
    halls,
    groupedBooths,
    stats,
    loading,
    currentBooths,
    hallBboxes,
    mapSize,
  };
}

export default useBoothData;
