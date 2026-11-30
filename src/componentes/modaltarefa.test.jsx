import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ModalTarefa from './modaltarefa'

describe('ModalTarefa', () => {
  it('does not render when it is closed', () => {
    render(<ModalTarefa aberto={false} onFechar={vi.fn()} onSalvar={vi.fn()} />)

    expect(screen.queryByText('Nova tarefa')).not.toBeInTheDocument()
  })

  it('renders the create form with default values', () => {
    render(<ModalTarefa aberto onFechar={vi.fn()} onSalvar={vi.fn()} />)

    expect(screen.getByText('Nova tarefa')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Texto da tarefa')).toHaveValue('')
    expect(screen.getByPlaceholderText('CEP (opcional)')).toHaveValue('')
    expect(screen.getByRole('combobox')).toHaveValue('media')
  })

  it('prefills the form when editing a task', () => {
    render(
      <ModalTarefa
        aberto
        onFechar={vi.fn()}
        onSalvar={vi.fn()}
        tarefa={{
          id: 8,
          texto: 'Revisar entrega',
          CEP: '50000-000',
          localidade: 'Recife/PE',
          prioridade: 'alta',
          coluna: 'andamento',
        }}
      />,
    )

    expect(screen.getByText('Editar tarefa')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Texto da tarefa')).toHaveValue('Revisar entrega')
    expect(screen.getByPlaceholderText('CEP (opcional)')).toHaveValue('50000-000')
    expect(screen.getByText('Recife/PE')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveValue('alta')
  })

  it('updates fields and calls save with form values', async () => {
    const user = userEvent.setup()
    const onSalvar = vi.fn().mockResolvedValue(true)
    const onFechar = vi.fn()
    render(<ModalTarefa aberto coluna="andamento" onFechar={onFechar} onSalvar={onSalvar} />)

    await user.type(screen.getByPlaceholderText('Texto da tarefa'), 'Nova entrega')
    await user.type(screen.getByPlaceholderText('CEP (opcional)'), '50000')
    await user.selectOptions(screen.getByRole('combobox'), 'alta')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(onSalvar).toHaveBeenCalledWith({
      id: undefined,
      texto: 'Nova entrega',
      cidade: '',
      localidade: '',
      cep: '50000',
      CEP: '50000',
      prioridade: 'alta',
      coluna: 'andamento',
    })
    expect(onFechar).toHaveBeenCalledOnce()
  })

  it('closes on Cancelar or Escape', async () => {
    const user = userEvent.setup()
    const onFechar = vi.fn()
    const { rerender } = render(
      <ModalTarefa aberto onFechar={onFechar} onSalvar={vi.fn()} />,
    )

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onFechar).toHaveBeenCalledOnce()

    onFechar.mockClear()
    rerender(<ModalTarefa aberto onFechar={onFechar} onSalvar={vi.fn()} />)
    await user.keyboard('{Escape}')

    expect(onFechar).toHaveBeenCalledOnce()
  })

  it('keeps the form open and re-enables save when saving reports failure', async () => {
    const user = userEvent.setup()
    let finishSave
    const onSalvar = vi.fn(
      () => new Promise((resolve) => {
        finishSave = resolve
      }),
    )
    const onFechar = vi.fn()
    render(<ModalTarefa aberto onFechar={onFechar} onSalvar={onSalvar} />)

    await user.type(screen.getByPlaceholderText('Texto da tarefa'), 'Salvar depois')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(screen.getByRole('button', { name: 'Salvando...' })).toBeDisabled()
    finishSave(false)

    expect(await screen.findByRole('button', { name: 'Salvar' })).toBeEnabled()
    expect(screen.getByText('Nova tarefa')).toBeInTheDocument()
    expect(onFechar).not.toHaveBeenCalled()
  })
})
