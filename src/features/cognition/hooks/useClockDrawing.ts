import { useCallback, useMemo, useRef, useState } from 'react';
import { PanResponder, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import type { ClockPoint, ClockStroke } from '@/features/cognition/constants/cognition';
export function useClockDrawing(onStroke: (stroke: ClockStroke) => void, onDrawingChange: (value: boolean) => void, disabled: boolean) {
  const [activeStroke, setActiveStroke] = useState<ClockStroke>([]); const points = useRef<ClockStroke>([]); const size = useRef(320);
  const callback = useRef(onStroke); callback.current = onStroke; const change = useRef(onDrawingChange); change.current = onDrawingChange;
  const blocked = useRef(disabled); blocked.current = disabled;
  const onLayout = useCallback((event: LayoutChangeEvent) => { size.current = Math.max(1, event.nativeEvent.layout.width); }, []);
  const point = (event: GestureResponderEvent): ClockPoint => ({ x: Math.max(0, Math.min(320, event.nativeEvent.locationX / size.current * 320)), y: Math.max(0, Math.min(320, event.nativeEvent.locationY / size.current * 320)) });
  const complete = () => { if (points.current.length) callback.current([...points.current]); points.current = []; setActiveStroke([]); change.current(false); };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !blocked.current,
    onMoveShouldSetPanResponder: () => !blocked.current,
    onPanResponderGrant: event => { points.current = [point(event)]; setActiveStroke([...points.current]); change.current(true); },
    onPanResponderMove: event => {
      const next = point(event); const previous = points.current[points.current.length - 1];
      if (points.current.length >= 800 || (previous && Math.hypot(next.x - previous.x, next.y - previous.y) < 1.5)) return;
      points.current.push(next); setActiveStroke([...points.current]);
    },
    onPanResponderRelease: complete, onPanResponderTerminate: complete,
    onPanResponderTerminationRequest: () => false, onShouldBlockNativeResponder: () => true,
  }), []);
  return { activeStroke, onLayout, panHandlers: responder.panHandlers };
}
