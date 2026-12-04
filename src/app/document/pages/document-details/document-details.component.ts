import { AsyncPipe } from '@angular/common'
import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core'
import { FormArray, ReactiveFormsModule } from '@angular/forms'
import { LetDirective } from '@ngrx/component'
import { Store } from '@ngrx/store'
import { TranslateModule } from '@ngx-translate/core'
import { map, Observable, Subscription } from 'rxjs'
import { PrimeIcons, SelectItem } from 'primeng/api'
import { TabsModule } from 'primeng/tabs'

import { Action, AngularAcceleratorModule, BreadcrumbService } from '@onecx/angular-accelerator'
import { PortalPageComponent } from '@onecx/angular-utils'

import {
  addCharacteristic,
  createDocumentDetailsForm,
  getAttachmentFormArray,
  getCharacteristicsFormArray,
  patchDocumentDetailsForm,
  removeCharacteristic
} from '../../utils/document-details-form.factory'
import {
  DocumentAttachmentFormGroup,
  DocumentAttachmentFormValue,
  DocumentCharacteristicsFormGroup,
  DocumentDetailsFormGroup
} from '../../types/document-create.types'
import { DocumentDetailsFormComponent } from '../../components/document-details-form/document-details-form.component'
import { DocumentDetailsActions } from './document-details.actions'
import { selectDocumentDetailsViewModel, selectDocumentTypes } from './document-details.selectors'
import { DocumentDetailsViewModel } from './document-details.viewmodel'
import { DocumentDetailsCharacteristicsComponent } from './components/document-details-characteristics/document-details-characteristics.component'
import { DocumentDetailsAttachmentListComponent } from './components/document-details-attachment-list/document-details-attachment-list.component'

@Component({
  selector: 'app-document-details',
  imports: [
    TabsModule,
    AsyncPipe,
    PortalPageComponent,
    TranslateModule,
    ReactiveFormsModule,
    AngularAcceleratorModule,
    LetDirective,
    DocumentDetailsCharacteristicsComponent,
    DocumentDetailsAttachmentListComponent,
    DocumentDetailsFormComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './document-details.component.html'
})
export class DocumentDetailsComponent implements OnInit, OnDestroy {
  private readonly breadcrumbService = inject(BreadcrumbService)
  private readonly store = inject(Store)
  private readonly sub = new Subscription()

  viewModel$: Observable<DocumentDetailsViewModel>

  headerActions$!: Observable<Action[]>

  public formGroup!: DocumentDetailsFormGroup

  constructor() {
    this.viewModel$ = this.store.select(selectDocumentDetailsViewModel)
    this.setForm()
    this.makeSubscriptions()
    this.setHeaderActions()
  }

  ngOnInit(): void {
    this.breadcrumbService.setItems([
      {
        labelKey: 'DOCUMENT_SEARCH.HEADER',
        titleKey: 'DOCUMENT_SEARCH.HEADER',
        routerLink: '../..'
      },
      {
        titleKey: 'DOCUMENT_DETAILS.BREADCRUMB',
        labelKey: 'DOCUMENT_DETAILS.BREADCRUMB'
      }
    ])
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe()
  }

  edit() {
    this.store.dispatch(DocumentDetailsActions.editButtonClicked())
  }

  cancel() {
    this.store.dispatch(
      DocumentDetailsActions.cancelButtonClicked({
        dirty: this.formGroup.dirty
      })
    )
  }

  save() {
    this.store.dispatch(
      DocumentDetailsActions.saveButtonClicked({
        details: this.formGroup.getRawValue()
      })
    )
  }

  delete() {
    this.store.dispatch(DocumentDetailsActions.deleteButtonClicked())
  }

  onAttachmentDownload(attachment: DocumentAttachmentFormValue): void {
    this.store.dispatch(
      DocumentDetailsActions.startAttachmentDownload({
        attachmentId: attachment.id!,
        fileName: attachment.fileName!
      })
    )
  }

  onCharacteristicRemove(index: number) {
    removeCharacteristic(this.formGroup, index)
  }

  onCharacteristicAdd() {
    addCharacteristic(this.formGroup)
  }

  onFileUploadRetry({ id, fileName }: { id: string; fileName: string }) {
    this.store.dispatch(DocumentDetailsActions.retryFileUpload({ attachmentId: id, fileName }))
  }

  private makeSubscriptions() {
    this.sub.add(this.viewModel$.subscribe((vm) => this.updateFormValue(vm)))
  }

  private setForm() {
    this.formGroup = createDocumentDetailsForm()
    this.formGroup.disable()
  }

  private setHeaderActions() {
    this.headerActions$ = this.viewModel$.pipe(
      map((vm) => {
        const actions: Action[] = [
          {
            titleKey: 'DOCUMENT_DETAILS.GENERAL.BACK',
            labelKey: 'DOCUMENT_DETAILS.GENERAL.BACK',
            show: 'always',
            disabled: !vm.backNavigationPossible,
            showCondition: !vm.editMode,
            actionCallback: () => {
              this.store.dispatch(DocumentDetailsActions.navigateBackButtonClicked())
            }
          },
          {
            titleKey: 'DOCUMENT_DETAILS.GENERAL.EDIT',
            labelKey: 'DOCUMENT_DETAILS.GENERAL.EDIT',
            show: 'always',
            icon: PrimeIcons.PENCIL,
            conditional: true,
            permission: 'DOCUMENT#EDIT',
            showCondition: !vm.editMode,
            actionCallback: () => {
              this.edit()
            }
          },
          {
            titleKey: 'DOCUMENT_DETAILS.GENERAL.CANCEL',
            labelKey: 'DOCUMENT_DETAILS.GENERAL.CANCEL',
            show: 'always',
            icon: PrimeIcons.TIMES,
            conditional: true,
            showCondition: vm.editMode,
            disabled: vm.isSubmitting,
            actionCallback: () => {
              this.cancel()
            }
          },
          {
            titleKey: 'DOCUMENT_DETAILS.GENERAL.SAVE',
            labelKey: 'DOCUMENT_DETAILS.GENERAL.SAVE',
            show: 'always',
            icon: PrimeIcons.SAVE,
            conditional: true,
            disabled: vm.isSubmitting,
            showCondition: vm.editMode,
            actionCallback: () => {
              this.save()
            }
          },
          {
            titleKey: 'DOCUMENT_DETAILS.GENERAL.DELETE',
            labelKey: 'DOCUMENT_DETAILS.GENERAL.DELETE',
            icon: PrimeIcons.TRASH,
            show: 'asOverflow',
            btnClass: '',
            conditional: true,
            showCondition: !vm.editMode,
            actionCallback: () => {
              this.delete()
            }
          }
        ]
        return actions
      })
    )
  }

  private updateFormValue(vm: DocumentDetailsViewModel) {
    if (!vm.editMode) {
      patchDocumentDetailsForm(this.formGroup, vm.details)
      this.formGroup.markAsPristine()
    }

    this.toggleFormState(vm.editMode)
  }

  private toggleFormState(editMode: boolean): void {
    if (editMode) {
      this.formGroup.enable()
      return
    }

    this.formGroup.disable()
  }

  get documentTypes$(): Observable<SelectItem[]> {
    return this.store.select(selectDocumentTypes)
  }

  get attachmentsFormArray(): FormArray<DocumentAttachmentFormGroup> {
    return getAttachmentFormArray(this.formGroup)
  }

  get characteristicsFormArray(): FormArray<DocumentCharacteristicsFormGroup> {
    return getCharacteristicsFormArray(this.formGroup)
  }
}
