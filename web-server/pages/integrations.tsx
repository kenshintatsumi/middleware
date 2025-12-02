import { AddRounded, InfoRounded } from '@mui/icons-material';
import { LoadingButton } from '@mui/lab';
import { Button, Card, Divider } from '@mui/material';
import { differenceInMilliseconds } from 'date-fns';
import { millisecondsInMinute } from 'date-fns/constants';
import { useEffect, useMemo } from 'react';
import { Authenticated } from 'src/components/Authenticated';

import { handleApi } from '@/api-helpers/axios-api-instance';
import { FlexBox } from '@/components/FlexBox';
import { Line } from '@/components/Text';
import { ROUTES } from '@/constants/routes';
import { FetchState } from '@/constants/ui-states';
import { GithubIntegrationCard } from '@/content/Dashboards/GithubIntegrationCard';
import { GitlabIntegrationCard } from '@/content/Dashboards/GitlabIntegrationCard';
import { PageWrapper } from '@/content/PullRequests/PageWrapper';
import { useAuth } from '@/hooks/useAuth';
import { useBoolState, useEasyState } from '@/hooks/useEasyState';
import ExtendedSidebarLayout from '@/layouts/ExtendedSidebarLayout';
import { appSlice } from '@/slices/app';
import { fetchTeams } from '@/slices/team';
import { useDispatch, useSelector } from '@/store';
import { PageLayout } from '@/types/resources';
import { depFn } from '@/utils/fn';

const TIME_LIMIT_FOR_FORCE_SYNC = 10 * millisecondsInMinute;

function Integrations() {
  const isLoading = useSelector(
    (s) => s.team.requests?.teams === FetchState.REQUEST
  );

  return (
    <>
      <PageWrapper
        title={
          <FlexBox gap1 alignCenter>
            連携
          </FlexBox>
        }
        hideAllSelectors
        pageTitle="連携"
        showEvenIfNoTeamSelected={true}
        isLoading={isLoading}
      >
        <Content />
      </PageWrapper>
    </>
  );
}

Integrations.getLayout = (page: PageLayout) => (
  <Authenticated>
    <ExtendedSidebarLayout>{page}</ExtendedSidebarLayout>
  </Authenticated>
);

export default Integrations;

const Content = () => {
  const { orgId, integrations, integrationList } = useAuth();
  const hasCodeProviderLinked = integrationList.length > 0;
  const teamCount = useSelector((s) => s.team.teams?.length);
  const dispatch = useDispatch();
  const loadedTeams = useBoolState(false);
  const forceSyncing = useBoolState(false);
  const localLastForceSyncedAt = useEasyState<Date | null>(null);
  const showCreationCTA =
    hasCodeProviderLinked && !teamCount && loadedTeams.value;

  const lastSyncMap = useMemo(() => {
    return integrationList
      .map((item) => {
        const linkedAt =
          integrations[item as 'github' | 'gitlab' | 'bitbucket'].linked_at;
        if (!linkedAt) return null;
        const codeProviderLinkedAt = new Date(linkedAt);
        const currentDate = new Date();
        const diff = differenceInMilliseconds(
          currentDate,
          codeProviderLinkedAt
        );
        return diff;
      })
      .filter(Boolean);
  }, [integrationList, integrations]);

  const showForceSyncBtn = useMemo(() => {
    if (!hasCodeProviderLinked) return false;
    if (!teamCount) return false;

    if (!lastSyncMap.length) return true;

    return lastSyncMap.every((diff) => diff >= TIME_LIMIT_FOR_FORCE_SYNC);
  }, [hasCodeProviderLinked, lastSyncMap, teamCount]);

  const enableForceSyncBtn = useMemo(() => {
    const diff = differenceInMilliseconds(
      new Date(),
      localLastForceSyncedAt.value
    );
    if (diff >= TIME_LIMIT_FOR_FORCE_SYNC) return true;
    if (!lastSyncMap.length) return true;
    return lastSyncMap.some((diff) => diff >= TIME_LIMIT_FOR_FORCE_SYNC);
  }, [lastSyncMap, localLastForceSyncedAt.value]);

  useEffect(() => {
    if (!orgId || !integrationList.length) return;
    if (!hasCodeProviderLinked) {
      dispatch(appSlice.actions.setSingleTeam([]));
      return;
    }
    if (hasCodeProviderLinked && !teamCount) {
      dispatch(
        fetchTeams({
          org_id: orgId
        })
      ).finally(loadedTeams.true);
    }
  }, [
    dispatch,
    hasCodeProviderLinked,
    integrationList,
    loadedTeams.true,
    orgId,
    teamCount
  ]);

  useEffect(() => {
    if (!orgId) return;
    handleApi<{ last_force_synced_at: DateString | null }>(
      `/internal/${orgId}/sync_repos`
    ).then((res) => {
      depFn(localLastForceSyncedAt.set, new Date(res.last_force_synced_at));
    });
  }, [localLastForceSyncedAt.set, orgId]);

  const showDoraCTA = useMemo(
    () => Boolean(teamCount) && Boolean(hasCodeProviderLinked),
    [hasCodeProviderLinked, teamCount]
  );

  return (
    <FlexBox col gap2 fill>
      <FlexBox justifyBetween height={'52px'} alignCenter gap2>
        <Line white fontSize={'24px'}>
          コードサービスを連携してチームのDORAメトリクスを表示
        </Line>
        {showDoraCTA && (
          <Button
            href={ROUTES.DORA_METRICS.PATH}
            variant="contained"
            sx={{ flexShrink: 0 }}
          >
            <FlexBox centered fullWidth p={2 / 3}>
              DORAへ進む {'->'}
            </FlexBox>
          </Button>
        )}
      </FlexBox>

      <Divider sx={{ mb: '10px' }} />
      <FlexBox gap={2}>
        <GithubIntegrationCard />
        <GitlabIntegrationCard />
      </FlexBox>
      {showCreationCTA && (
        <FlexBox mt={'56px'} col fit alignStart>
          <Line fontSize={'24px'} semibold white>
            チームを作成して始めましょう！
          </Line>
          <Line fontSize={'16px'} mt="9px">
            チーム名を追加し、リポジトリを追加するだけで準備完了です。
          </Line>
          <Button
            variant="contained"
            sx={{ mt: 3 }}
            href={ROUTES.TEAMS.PATH}
            startIcon={<AddRounded />}
            size="large"
          >
            <FlexBox gap1>
              <Line white>チームを作成</Line>
            </FlexBox>
          </Button>
        </FlexBox>
      )}

      {showForceSyncBtn && (
        <FlexBox component={Card} justifyBetween p={1} alignCenter mt="auto">
          <FlexBox fit gap1 centered ml={1}>
            <InfoRounded fontSize="small" />
            <FlexBox col>
              <Line>
                <Line bold>強制同期を開始</Line>すると、すべての連携済み
                サービスを強制的に同期します。
              </Line>
              <Line tiny secondary>
                次の同期サイクルを待たずに、今すぐ更新されたデータを
                表示したい場合に便利です。
              </Line>
            </FlexBox>
          </FlexBox>
          <LoadingButton
            type="submit"
            variant="outlined"
            color="primary"
            disabled={!enableForceSyncBtn}
            loading={forceSyncing.value}
            sx={{
              '&.Mui-disabled': {
                borderColor: 'secondary.light'
              }
            }}
            onClick={async () => {
              forceSyncing.true();
              handleApi<{ last_force_synced_at: DateString | null }>(
                `/internal/${orgId}/sync_repos`,
                {
                  method: 'POST'
                }
              )
                .then((res) => {
                  depFn(
                    localLastForceSyncedAt.set,
                    new Date(res.last_force_synced_at)
                  );
                })
                .finally(forceSyncing.false);
            }}
          >
            強制同期を開始
          </LoadingButton>
        </FlexBox>
      )}
    </FlexBox>
  );
};
