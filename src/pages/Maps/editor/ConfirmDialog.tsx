import { Button, Group, Modal, Text } from '@mantine/core';

export interface ConfirmDialogState {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
}

/** Modal de confirmación para acciones destructivas del editor —
 * reemplaza ``window.confirm`` (nativo, bloqueante y sin estilo). */
const ConfirmDialog = ({
  state,
  onClose,
}: {
  state: ConfirmDialogState | null;
  onClose: () => void;
}) => (
  <Modal
    opened={state !== null}
    onClose={onClose}
    title={state?.title}
    size="sm"
    centered
  >
    {state && (
      <>
        {state.message && (
          <Text size="sm" c="dimmed" mb="md">
            {state.message}
          </Text>
        )}
        <Group justify="flex-end" gap="sm">
          <Button variant="light" color="gray" onClick={onClose}>
            {state.cancelLabel ?? 'Cancelar'}
          </Button>
          <Button
            color={state.danger ? 'red' : 'blue'}
            loading={state.loading}
            onClick={() => {
              state.onConfirm();
              onClose();
            }}
          >
            {state.confirmLabel ?? 'Confirmar'}
          </Button>
        </Group>
      </>
    )}
  </Modal>
);

export default ConfirmDialog;
