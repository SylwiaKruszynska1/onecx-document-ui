import { AsyncPipe } from '@angular/common'
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core'
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms'
import { LetDirective } from '@ngrx/component'
import { Store } from '@ngrx/store'
import { TranslateModule } from '@ngx-translate/core'
import { map, Observable } from 'rxjs'

import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { FloatLabelModule } from 'primeng/floatlabel'
import { InputTextModule } from 'primeng/inputtext'
import { PrimeIcons } from 'primeng/api'
import { Textarea } from 'primeng/textarea'

import {
  Action,
  AngularAcceleratorModule,
  BreadcrumbService,
  DataSortDirection,
  InteractiveDataViewComponentState,
  RowListGridData,
  SearchHeaderComponentState
} from '@onecx/angular-accelerator'
import { PortalPageComponent } from '@onecx/angular-utils'

import { DocumentType } from 'src/app/shared/generated'
import { DocumentTypeSearchActions } from './document-type-search.actions'
import { selectDocumentTypeSearchViewModel } from './document-type-search.selectors'
import { DocumentTypeSearchViewModel } from './document-type-search.viewmodel'
import { documentTypeSearchColumns } from './document-type-search.columns'

@Component({
  selector: 'app-document-type-search',
  imports: [
    TranslateModule,
    CheckboxModule,
    ButtonModule,
    ReactiveFormsModule,
    DialogModule,
    InputTextModule,
    Textarea,
    AngularAcceleratorModule,
    AsyncPipe,
    PortalPageComponent,
    LetDirective,
    FloatLabelModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './document-type-search.component.html'
})
export class DocumentTypeSearchComponent implements OnInit {
  private readonly breadcrumbService = inject(BreadcrumbService)
  private readonly formBuilder = inject(FormBuilder)
  private readonly store = inject(Store)

  viewModel$: Observable<DocumentTypeSearchViewModel>
  defaultDataSortDirection: DataSortDirection
  headerActions$: Observable<Action[]>
  documentTypeFormGroup: FormGroup
  searchForm: FormGroup
  public displayedColumnKeys: string[] = []

  constructor() {
    this.viewModel$ = this.store.select(selectDocumentTypeSearchViewModel)
    this.defaultDataSortDirection = DataSortDirection.NONE
    this.headerActions$ = this.buildHeaderActions()
    this.documentTypeFormGroup = this.buildForm(false)
    this.searchForm = this.buildForm(true)
    this.displayedColumnKeys = documentTypeSearchColumns.map((column) => column.id)
  }

  ngOnInit() {
    this.breadcrumbService.setItems([
      {
        titleKey: 'DOCUMENT_TYPE_SEARCH.BREADCRUMB',
        labelKey: 'DOCUMENT_TYPE_SEARCH.BREADCRUMB',
        routerLink: '/document/document-types'
      }
    ])
  }

  resultComponentStateChanged(state: InteractiveDataViewComponentState) {
    this.store.dispatch(DocumentTypeSearchActions.resultComponentStateChanged(state))
  }

  searchHeaderComponentStateChanged(state: SearchHeaderComponentState) {
    this.store.dispatch(DocumentTypeSearchActions.searchHeaderComponentStateChanged(state))
  }

  search(formGroup: FormGroup) {
    const searchCriteria = formGroup.getRawValue()
    this.store.dispatch(DocumentTypeSearchActions.searchButtonClicked({ searchCriteria }))
  }

  resetSearch() {
    this.searchForm.reset()
    this.store.dispatch(DocumentTypeSearchActions.resetButtonClicked())
  }

  editItem({ id }: RowListGridData) {
    const documentType = this.getDocumentTypeById(id)
    if (documentType) {
      this.store.dispatch(
        DocumentTypeSearchActions.editDocumentTypeButtonClicked({
          documentType
        })
      )
    }
  }

  deleteItem({ id }: RowListGridData) {
    this.store.dispatch(
      DocumentTypeSearchActions.deleteDocumentTypeButtonClicked({
        id: String(id)
      })
    )
  }

  openCreateDialog() {
    this.documentTypeFormGroup.reset()
    this.store.dispatch(DocumentTypeSearchActions.createDialogOpened())
  }

  closeDialog() {
    this.documentTypeFormGroup.reset()
    this.store.dispatch(DocumentTypeSearchActions.dialogClosed())
  }

  saveDocumentType(editingDocumentType: DocumentType | null) {
    if (this.documentTypeFormGroup.invalid) {
      return
    }
    const { name, description, activeStatus } = this.documentTypeFormGroup.getRawValue()
    if (editingDocumentType?.id) {
      this.store.dispatch(
        DocumentTypeSearchActions.updateDocumentTypeButtonClicked({
          id: editingDocumentType.id,
          name,
          description,
          activeStatus
        })
      )
    } else {
      this.store.dispatch(
        DocumentTypeSearchActions.createDocumentTypeButtonClicked({
          name,
          description,
          activeStatus
        })
      )
    }
    this.documentTypeFormGroup.reset()
  }

  onDialogShow(editingDocumentType: DocumentType | null) {
    this.documentTypeFormGroup.reset({
      name: editingDocumentType?.name ?? '',
      description: editingDocumentType?.description ?? '',
      activeStatus: editingDocumentType?.activeStatus ?? false
    })
  }

  isFormInvalid(): boolean {
    return this.documentTypeFormGroup.invalid
  }

  private getDocumentTypeById(id: string | number): DocumentType | undefined {
    let result: DocumentType | undefined
    this.viewModel$
      .pipe(
        map((vm) => vm.results.find((r) => r.id === id)),
        map((row) =>
          row
            ? ({
                id: String(row.id),
                name: row['name'],
                description: row['description'],
                activeStatus: row['activeStatus']
              } as DocumentType)
            : undefined
        )
      )
      .subscribe((v) => (result = v))
      .unsubscribe()
    return result
  }

  private buildHeaderActions(): Observable<Action[]> {
    return this.viewModel$.pipe(
      map(() => [
        {
          labelKey: 'DOCUMENT_TYPE_SEARCH.HEADER_ACTIONS.BACK',
          icon: PrimeIcons.ARROW_LEFT,
          titleKey: 'DOCUMENT_TYPE_SEARCH.HEADER_ACTIONS.BACK',
          show: 'always' as const,
          permission: 'DOCUMENT#VIEW',
          actionCallback: () => this.navigateBack()
        },
        {
          labelKey: 'DOCUMENT_TYPE_SEARCH.HEADER_ACTIONS.CREATE',
          icon: PrimeIcons.PLUS,
          titleKey: 'DOCUMENT_TYPE_SEARCH.HEADER_ACTIONS.CREATE',
          show: 'always' as const,
          permission: 'DOCUMENT#CREATE',
          actionCallback: () => this.openCreateDialog()
        }
      ])
    )
  }
  navigateBack(): void {
    this.store.dispatch(DocumentTypeSearchActions.navigateBackButtonClicked())
  }

  private buildForm(isSearchForm = false): FormGroup {
    return this.formBuilder.group({
      name: [null, isSearchForm ? [] : [Validators.required]],
      ...(isSearchForm
        ? {}
        : {
            description: [null],
            activeStatus: [false]
          })
    })
  }
}
