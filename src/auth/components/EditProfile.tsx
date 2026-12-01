import { useState } from 'react';
import { Alert, Button, Divider, Group, Modal, PasswordInput, Stack, TextInput } from '@mantine/core';
import { useAuth } from '../context/useAuth';

interface EditProfileProps {
  onClose: () => void;
}

const EditProfile = ({ onClose }: EditProfileProps) => {
  const { user, updateProfile } = useAuth();
  const [formData, setFormData] = useState({
    email: user?.email || '',
    full_name: user?.name || '',
    new_password: '',
    confirm_password: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError(null);
    setSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (formData.new_password || formData.confirm_password) {
        if (formData.new_password !== formData.confirm_password) {
          setError('Las contraseñas nuevas no coinciden');
          setIsLoading(false);
          return;
        }
        if (formData.new_password.length < 6) {
          setError('La nueva contraseña debe tener al menos 6 caracteres');
          setIsLoading(false);
          return;
        }
      }

      const updateData: { email?: string; full_name?: string; password?: string } = {};

      if (formData.email !== (user?.email ?? '')) {
        updateData.email = formData.email;
      }
      if (formData.full_name !== user?.name) {
        updateData.full_name = formData.full_name;
      }
      if (formData.new_password) {
        updateData.password = formData.new_password;
      }

      if (Object.keys(updateData).length === 0) {
        setError('No hay cambios para guardar');
        setIsLoading(false);
        return;
      }

      await updateProfile(updateData);
      setSuccess(true);

      setFormData({
        ...formData,
        new_password: '',
        confirm_password: '',
      });

      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar perfil');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal opened onClose={onClose} title="Editar Perfil" centered radius="lg">
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          {error && <Alert color="red" variant="light">{error}</Alert>}
          {success && <Alert color="green" variant="light">Perfil actualizado exitosamente</Alert>}

          <TextInput
            label="Nombre Completo"
            name="full_name"
            value={formData.full_name}
            onChange={handleChange}
            placeholder="Tu nombre completo"
          />
          <TextInput
            label="Correo Electrónico"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="tu@email.com"
          />

          <Divider label="Cambiar contraseña (opcional)" labelPosition="center" />

          <PasswordInput
            label="Nueva Contraseña"
            name="new_password"
            value={formData.new_password}
            onChange={handleChange}
            placeholder="Mínimo 6 caracteres"
          />
          <PasswordInput
            label="Confirmar Nueva Contraseña"
            name="confirm_password"
            value={formData.confirm_password}
            onChange={handleChange}
            placeholder="Confirma tu nueva contraseña"
          />

          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" loading={isLoading}>
              Guardar Cambios
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
};

export default EditProfile;
