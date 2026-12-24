import { cn } from '@/features/common/utils'
import { Logicsig } from '../models'
import { ApplicationProgram } from '@/features/applications/components/application-program'
import { Card, CardContent } from '@/features/common/components/card'
import { DescriptionList } from '@/features/common/components/description-list'
import { useMemo } from 'react'
import { getSchemeDescription } from '../utils/pqsig-schemes'

type LogicsigProps = {
  signature: Logicsig
}

export const logicsigLabel = 'View Logic Signature Details'
export const logicsigSchemeLabel = 'Scheme'
export const logicsigSaltLabel = 'Salt'
export const logicsigArgsLabel = 'Arguments'

export function LogicsigDetails({ signature }: LogicsigProps) {
  return (
    <div className={cn('space-y-2')}>
      <h3>LogicSig</h3>
      {signature.salted && <SaltedLogicsigDetails salted={signature.salted} />}
      <ApplicationProgram tabsListAriaLabel={logicsigLabel} base64Program={signature.logic} />
    </div>
  )
}

function SaltedLogicsigDetails({ salted }: { salted: NonNullable<Logicsig['salted']> }) {
  const items = useMemo(
    () => [
      {
        dt: logicsigSchemeLabel,
        dd: getSchemeDescription(salted.scheme),
      },
      {
        dt: logicsigSaltLabel,
        dd: salted.salt,
      },
      ...(salted.args.length > 0
        ? [
            {
              dt: logicsigArgsLabel,
              dd: (
                <ol>
                  {salted.args.map((arg, index) => (
                    <li key={index} className="break-all">
                      {arg || '(empty)'}
                    </li>
                  ))}
                </ol>
              ),
            },
          ]
        : []),
    ],
    [salted.scheme, salted.salt, salted.args]
  )

  return (
    <Card>
      <CardContent className={cn('space-y-1')}>
        <DescriptionList items={items} />
      </CardContent>
    </Card>
  )
}
