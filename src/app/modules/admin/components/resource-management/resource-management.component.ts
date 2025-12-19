import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ResourceService } from '../../../../core/services/resource.service';
import { Resource, ResourceType } from '../../../../shared/models/resource.model';

// Material импорты
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

@Component({
  selector: 'app-resource-management',
  templateUrl: './resource-management.component.html',
  styleUrls: ['./resource-management.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCardModule,
    MatSlideToggleModule
  ]
})
export class ResourceManagementComponent implements OnInit {
  resources: Resource[] = [];
  resourceForm: FormGroup;
  isEditing = false;
  editingResourceId: string | null = null;
  
  resourceTypes = Object.values(ResourceType);

  displayedColumns: string[] = ['name', 'type', 'location', 'capacity', 'status', 'actions'];

  constructor(
    private resourceService: ResourceService,
    private fb: FormBuilder
  ) {
    this.resourceForm = this.createForm();
  }

  ngOnInit(): void {
    this.loadResources();
  }

  createForm(): FormGroup {
    return this.fb.group({
      name: ['', Validators.required],
      type: [ResourceType.MEETING_ROOM, Validators.required],
      description: [''],
      capacity: [null],
      location: [''],
      isActive: [true],
      features: [[]]
    });
  }

  loadResources(): void {
    this.resourceService.getResources().subscribe(resources => {
      this.resources = resources;
    });
  }

  onSubmit(): void {
    if (this.resourceForm.invalid) {
      return;
    }

    const resourceData = this.resourceForm.value;
    
    if (this.isEditing && this.editingResourceId) {
      this.resourceService.updateResource(this.editingResourceId, resourceData)
        .subscribe(() => {
          this.resetForm();
          this.loadResources();
        });
    } else {
      this.resourceService.createResource(resourceData)
        .subscribe(() => {
          this.resetForm();
          this.loadResources();
        });
    }
  }

  editResource(resource: Resource): void {
    this.isEditing = true;
    this.editingResourceId = resource.id;
    this.resourceForm.patchValue(resource);
  }

  deleteResource(id: string): void {
    if (confirm('Удалить ресурс?')) {
      this.resourceService.deleteResource(id).subscribe(() => {
        this.loadResources();
      });
    }
  }

  toggleResourceStatus(resource: Resource): void {
    const updatedResource = { ...resource, isActive: !resource.isActive };
    this.resourceService.updateResource(resource.id, updatedResource)
      .subscribe(() => {
        this.loadResources();
      });
  }

  resetForm(): void {
    this.resourceForm.reset({
      type: ResourceType.MEETING_ROOM,
      isActive: true,
      features: []
    });
    this.isEditing = false;
    this.editingResourceId = null;
  }

  getResourceTypeLabel(type: ResourceType): string {
    const labels: Record<ResourceType, string> = {
      [ResourceType.MEETING_ROOM]: 'Переговорная',
      [ResourceType.PROJECTOR]: 'Проектор',
      [ResourceType.LAPTOP]: 'Ноутбук',
      [ResourceType.OTHER]: 'Другое'
    };
    return labels[type] || type;
  }
}
