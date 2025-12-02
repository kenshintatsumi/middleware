import { LoadingButton } from '@mui/lab';
import { Box, Button, Divider, TextField } from '@mui/material';
import { useSnackbar } from 'notistack';
import { FC, useCallback, useEffect, useState } from 'react';

import { FetchState } from '@/constants/ui-states';
import { useAuth } from '@/hooks/useAuth';
import { useEasyState } from '@/hooks/useEasyState';
import {
  getDefaultSyncDaysSettings,
  updateDefaultSyncDaysSettings
} from '@/slices/org';
import { useDispatch, useSelector } from '@/store';
import { depFn } from '@/utils/fn';

import { FlexBox } from '../FlexBox';
import { Line } from '../Text';

const MAXIMUM_SYNC_DAYS = 366;

export const SyncDaysSetting: FC = () => {
  const dispatch = useDispatch();
  const { orgId } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const initialSyncDays = useSelector((state) => state.org.defaultSyncDays);
  const syncDays = useEasyState<number>(null);
  const [error, setError] = useState('');
  const isSaving = useSelector(
    (s) => s.org.requests?.defaultSyncDays === FetchState.REQUEST
  );

  const handleDiscard = () => {
    syncDays.set(initialSyncDays);
    setError('');
  };

  const handleSave = useCallback(async () => {
    const res = await dispatch(
      updateDefaultSyncDaysSettings({
        orgId,
        defaultSyncDays: syncDays.value
      })
    );
    if (res.meta.requestStatus === 'rejected') {
      handleDiscard();
      return enqueueSnackbar('デフォルト同期日数の更新に失敗しました', {
        variant: 'error',
        autoHideDuration: 2000
      });
    }
    enqueueSnackbar(
      'デフォルト同期日数が正常に更新されました。データは間もなく同期されます。',
      {
        variant: 'success',
        autoHideDuration: 3000
      }
    );
  }, [
    syncDays.value,
    initialSyncDays,
    dispatch,
    orgId,
    enqueueSnackbar,
    handleDiscard
  ]);

  useEffect(() => {
    if (!orgId) return;
    dispatch(getDefaultSyncDaysSettings({ orgId }));
  }, [orgId, dispatch]);

  useEffect(() => {
    depFn(syncDays.set, initialSyncDays);
  }, [syncDays.set, initialSyncDays]);

  return (
    <FlexBox col gap2>
      <Line bold white fontSize="20px">
        組織設定
      </Line>

      <Divider />
      {syncDays.value !== null && (
        <>
          <FlexBox gap1 alignCenter justifyBetween>
            <FlexBox col flexGrow={1}>
              <Line big bold>
                同期日数
              </Line>
              <Box>
                読み込む過去の日数を選択してください。日数が多いほど同期時間が長くなる場合があります。
              </Box>
            </FlexBox>

            <FlexBox alignCenter>
              <TextField
                value={syncDays.value}
                onChange={(e) => {
                  const days = Number(e.target.value);
                  if (isNaN(days)) return;
                  if (days < initialSyncDays)
                    setError('現在の同期日数より少なくすることはできません');
                  else if (days > MAXIMUM_SYNC_DAYS)
                    setError(
                      `同期日数は${MAXIMUM_SYNC_DAYS}日を超えることはできません`
                    );
                  else setError('');
                  syncDays.set(days);
                }}
                placeholder="デフォルト同期日数"
                sx={{ minWidth: '240px' }}
                autoComplete="off"
                error={Boolean(error)}
                label={error}
              />
            </FlexBox>
          </FlexBox>
          <FlexBox
            sx={{
              justifyContent: 'flex-end',
              marginTop: '16px'
            }}
            gap2
          >
            <Button
              variant="outlined"
              disabled={isSaving}
              sx={{
                '&.Mui-disabled': {
                  borderColor: 'secondary.light'
                },
                width: '160px'
              }}
              onClick={handleDiscard}
            >
              破棄
            </Button>
            <LoadingButton
              type="submit"
              variant="outlined"
              color="primary"
              loading={isSaving}
              disabled={syncDays.value === initialSyncDays || Boolean(error)}
              sx={{
                '&.Mui-disabled': {
                  borderColor: 'secondary.light'
                },
                width: '160px'
              }}
              onClick={handleSave}
            >
              保存
            </LoadingButton>
          </FlexBox>
        </>
      )}
    </FlexBox>
  );
};
