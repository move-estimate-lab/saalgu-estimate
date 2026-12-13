import { Button } from '../../../shared/ui/Button';
import type { RouteMaps } from '../contracts/maps';
import { useDirections } from '../hooks/useDirections';

export function DirectionsActions({
  maps,
  addresses,
}: {
  maps: RouteMaps;
  addresses: { origin: string; destination: string };
}) {
  const { open, loading, problem, ready } = useDirections(maps, addresses);
  const { directions } = maps;
  return (
    <div className="route-directions sg:flex sg:flex-wrap sg:items-center sg:gap-x-3 sg:[&>p]:basis-full">
      <Button
        type="button"
        variant="link"
        className="link"
        aria-disabled={Boolean(loading)}
        onClick={(event) => open('map', event.currentTarget)}
      >
        {loading === 'map' ? '위치 확인 중…' : directions.name + '에서 길찾기'}
      </Button>
      {directions.navigation && (
        <Button
          type="button"
          variant="link"
          className="link"
          aria-disabled={Boolean(loading)}
          onClick={(event) => open('navigation', event.currentTarget)}
        >
          {loading === 'navigation'
            ? '길 안내 준비 중…'
            : directions.navigation.name + (ready ? ' 길 안내 시작' : '로 안내받기')}
        </Button>
      )}
      {problem && (
        <p role="status">
          {problem === 'location' ? (
            <>
              입력한 주소의 위치를 확인하지 못했어요.{' '}
              <a
                href={directions.searchUrl(addresses.destination)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {directions.name}에서 도착지 검색
              </a>
            </>
          ) : (
            <>내비 앱을 열지 못했어요. {directions.name}에서 경로를 확인할 수 있어요.</>
          )}
        </p>
      )}
    </div>
  );
}
