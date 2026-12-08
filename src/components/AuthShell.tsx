import type { ReactNode } from 'react'
import { Barcode } from './Barcode'
import { LogoMark } from './Logo'

type Props = {
  /** Tiêu đề lớn của form, vd "Đăng nhập". */
  title: string
  subtitle: string
  /** Câu lớn trên cuống vé vàng bên trái. */
  stubText: string
  children: ReactNode
  footer: ReactNode
}

/**
 * Khung chung cho trang Đăng nhập / Đăng ký, vẽ thành một tấm vé:
 * cuống vé vàng (bên trái, hoặc bên trên khi màn hình hẹp) + đường xé nét đứt + 2 vết khuyết tròn + phần form.
 * Vết khuyết là 2 hình tròn cùng màu nền trang đặt đè lên mép thẻ, trông như bị đục lỗ.
 */
export function AuthShell({ title, subtitle, stubText, children, footer }: Props) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col rounded-2xl bg-surface shadow-ticket md:flex-row">
        <aside className="flex flex-col justify-between gap-6 rounded-t-2xl bg-stub p-6 text-on-stub md:w-64 md:shrink-0 md:rounded-l-2xl md:rounded-tr-none md:p-8">
          <LogoMark className="size-10" />
          <p className="text-2xl leading-snug font-extrabold tracking-tight text-balance md:text-[1.75rem]">
            {stubText}
          </p>
          <Barcode className="h-10 opacity-80" />
        </aside>

        <section className="relative flex-1 border-t-2 border-dashed border-line p-6 sm:p-10 md:border-t-0 md:border-l-2">
          <span aria-hidden="true" className="absolute -top-3.5 -left-3.5 size-7 rounded-full bg-paper" />
          <span
            aria-hidden="true"
            className="absolute -top-3.5 -right-3.5 size-7 rounded-full bg-paper md:top-auto md:right-auto md:-bottom-3.5 md:-left-3.5"
          />

          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-8 border-t border-line pt-6 text-sm text-muted">{footer}</div>
        </section>
      </div>
    </div>
  )
}
